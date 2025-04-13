package main

import (
	"crypto/ecdsa"
	"crypto/ed25519"
	"crypto/rsa"
	"crypto/sha256"
	"crypto/tls"
	"crypto/x509"
	"crypto/x509/pkix"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"os/signal"
	"runtime"
	"strings"
	"sync"
	"syscall"
	"time"
)

// Agent configuration
type Config struct {
	ServerURL      string   `json:"serverUrl"`
	ApiKey         string   `json:"apiKey"`
	AgentName      string   `json:"agentName"`
	ScanInterval   int      `json:"scanInterval"`
	DiscoveryPaths []string `json:"discoveryPaths"`
	LogLevel       string   `json:"logLevel"`
	AutoUpdate     bool     `json:"autoUpdate"`
	UpdateChannel  string   `json:"updateChannel"`
	ScanPorts      []int    `json:"scanPorts"`
	ProxyURL       string   `json:"proxyUrl"`
}

// Certificate information structure
type Certificate struct {
	Domain          string                 `json:"domain"`
	Name            string                 `json:"name"`
	IssuedBy        string                 `json:"issuedBy"`
	IssuedTo        string                 `json:"issuedTo"`
	ValidFrom       time.Time              `json:"validFrom"`
	ValidTo         time.Time              `json:"validTo"`
	Fingerprint     string                 `json:"fingerprint"`
	Server          string                 `json:"server"`
	CertificateData map[string]interface{} `json:"certificateData,omitempty"`
}

// Agent heartbeat data
type HeartbeatData struct {
	AgentID    string `json:"agentId"`
	ApiKey     string `json:"apiKey"`
	Status     string `json:"status"`
	Version    string `json:"version"`
	OS         string `json:"os"`
	Hostname   string `json:"hostname"`
	IPAddress  string `json:"ipAddress"`
	LastScanAt string `json:"lastScanAt"`
}

var (
	configPath = flag.String("config", "agent-config.json", "Path to the agent configuration file")
	apiKey     = flag.String("api-key", "", "API key for authentication with CertCop server")
	serverURL  = flag.String("server-url", "", "CertCop server URL")
	agentName  = flag.String("name", "", "Name of this agent")
	uninstall  = flag.Bool("uninstall", false, "Uninstall the agent including service and configuration")
	
	// Support legacy parameter names
	legacyAPIKey = flag.String("apikey", "", "API key for authentication with CertCop server (legacy)")
	legacyServerURL = flag.String("server", "", "CertCop server URL (legacy)")
	
	version    = "1.1.0" // Agent version
)

// Update related types
type UpdateInfo struct {
	Available     bool   `json:"available"`
	LatestVersion string `json:"latestVersion"`
	DownloadURL   string `json:"downloadUrl"`
	ReleaseNotes  string `json:"releaseNotes"`
	Mandatory     bool   `json:"mandatory"`
}

func main() {
	flag.Parse()

	// Handle uninstall request
	if *uninstall {
		log.Println("Uninstalling CertCop Agent...")
		err := uninstallAgent()
		if err != nil {
			log.Fatalf("Error during uninstallation: %v", err)
		}
		log.Println("Uninstallation completed successfully.")
		return
	}

	log.Println("Starting CertCop Agent v" + version)

	// Set up logging
	setupLogging()

	// On Windows, potentially show the UI if configuration is needed
	if runtime.GOOS == "windows" {
		uiShown := launchWindowsUI()
		if uiShown {
			log.Println("Agent configured through UI, continuing with execution")
		}
	}

	// Load configuration
	config, err := loadConfig(*configPath)
	if err != nil {
		log.Printf("Error loading config: %v. Using default configuration.", err)
		config = &Config{
			ServerURL:      *serverURL,
			ApiKey:         *apiKey,
			AgentName:      *agentName,
			ScanInterval:   60,
			DiscoveryPaths: []string{"localhost"},
			LogLevel:       "info",
		}
	}

	// Override config with command line args if provided
	// Check new-style flags first
	if *serverURL != "" {
		config.ServerURL = *serverURL
	} else if *legacyServerURL != "" {
		// Fall back to legacy flags
		config.ServerURL = *legacyServerURL
	}
	
	if *apiKey != "" {
		config.ApiKey = *apiKey
	} else if *legacyAPIKey != "" {
		// Fall back to legacy flags
		config.ApiKey = *legacyAPIKey
	}
	
	if *agentName != "" {
		config.AgentName = *agentName
	}

	// Validate required configuration
	if config.ServerURL == "" || config.ApiKey == "" {
		log.Fatal("Server URL and API Key are required. Provide them via config file or command line arguments.")
	}
	
	// Ensure server URL has a valid protocol
	if !strings.HasPrefix(config.ServerURL, "http://") && !strings.HasPrefix(config.ServerURL, "https://") {
		log.Printf("Warning: Adding https:// prefix to server URL which was missing protocol: %s", config.ServerURL)
		config.ServerURL = "https://" + config.ServerURL
	}

	// Register agent with server
	agentID, err := registerAgent(config)
	if err != nil {
		log.Fatalf("Failed to register agent: %v", err)
	}
	log.Printf("Agent registered with ID: %s", agentID)

	// Start heartbeat routine
	go startHeartbeat(config, agentID)

	// Start certificate discovery routine
	go startCertificateDiscovery(config, agentID)

	// Start update checker routine
	go startUpdateChecker(config, agentID)

	// Set up signal handling for graceful shutdown
	setupSignalHandling(config, agentID)

	// Keep the agent running
	select {}
}

// Set up logging with rotation and proper format
func setupLogging() {
	// Check if a logs directory exists, if not create it
	if _, err := os.Stat("logs"); os.IsNotExist(err) {
		err = os.Mkdir("logs", 0755)
		if err != nil {
			log.Printf("Warning: Could not create logs directory: %v", err)
		}
	}

	// Try to open a log file
	logFile, err := os.OpenFile("logs/agent.log", os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0644)
	if err != nil {
		log.Printf("Warning: Could not open log file: %v", err)
		return
	}

	// Set up multi-writer to output to both stdout and file
	multiWriter := io.MultiWriter(os.Stdout, logFile)
	log.SetOutput(multiWriter)

	// Set log format with timestamp
	log.SetFlags(log.LstdFlags | log.Lshortfile)
	log.Println("Logging initialized")
}

// Setup signal handling for graceful shutdown
func setupSignalHandling(config *Config, agentID string) {
	signals := make(chan os.Signal, 1)
	signal.Notify(signals, syscall.SIGINT, syscall.SIGTERM)

	go func() {
		sig := <-signals
		log.Printf("Received signal %s, shutting down gracefully...", sig)
		
		// Notify server about shutdown
		reportAgentStatus(config, agentID, "stopping", "Agent shutting down")
		
		log.Println("Goodbye!")
		os.Exit(0)
	}()
}

// Report agent status to server
func reportAgentStatus(config *Config, agentID, status, message string) error {
	data := map[string]interface{}{
		"agentId":  agentID,
		"apiKey":   config.ApiKey,
		"status":   status,
		"message":  message,
		"timestamp": time.Now().Format(time.RFC3339),
	}

	jsonData, err := json.Marshal(data)
	if err != nil {
		return err
	}

	// Create request
	req, err := http.NewRequest("POST", 
		fmt.Sprintf("%s/api/agents/status", config.ServerURL), 
		strings.NewReader(string(jsonData)))
	if err != nil {
		return err
	}

	// Set headers
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", config.ApiKey)

	// Use secure client with short timeout (we're shutting down)
	client := createSecureClient()
	client.Timeout = 5 * time.Second
	
	// Handle localhost case
	if strings.Contains(config.ServerURL, "localhost") {
		tr := client.Transport.(*http.Transport)
		tr.TLSClientConfig.InsecureSkipVerify = true
	}
	
	// Send request (don't wait for response as we're shutting down)
	client.Do(req)
	return nil
}

// Check for updates periodically
func startUpdateChecker(config *Config, agentID string) {
	// Check once at startup after a short delay
	time.Sleep(30 * time.Second)
	checkForUpdates(config, agentID)
	
	// Then check every 4 hours
	ticker := time.NewTicker(4 * time.Hour)
	defer ticker.Stop()
	
	for {
		select {
		case <-ticker.C:
			checkForUpdates(config, agentID)
		}
	}
}

// Check for updates from the server
func checkForUpdates(config *Config, agentID string) {
	log.Println("Checking for updates...")
	
	// Create request
	req, err := http.NewRequest("GET", 
		fmt.Sprintf("%s/api/agents/updates?version=%s&agentId=%s&os=%s&arch=%s", 
			config.ServerURL, 
			url.QueryEscape(version),
			url.QueryEscape(agentID),
			url.QueryEscape(runtime.GOOS),
			url.QueryEscape(runtime.GOARCH)), 
		nil)
	if err != nil {
		log.Printf("Error creating update check request: %v", err)
		return
	}
	
	// Set headers
	req.Header.Set("X-API-Key", config.ApiKey)
	req.Header.Set("User-Agent", fmt.Sprintf("CertCop-Agent/%s (%s; %s)", 
		version, runtime.GOOS, runtime.GOARCH))
	
	// Use secure client
	client := createSecureClient()
	client.Timeout = 30 * time.Second
	
	// Handle localhost case
	if strings.Contains(config.ServerURL, "localhost") {
		tr := client.Transport.(*http.Transport)
		tr.TLSClientConfig.InsecureSkipVerify = true
	}
	
	// Execute request
	resp, err := client.Do(req)
	if err != nil {
		log.Printf("Error checking for updates: %v", err)
		return
	}
	defer resp.Body.Close()
	
	// Process response
	if resp.StatusCode != http.StatusOK {
		log.Printf("Update check returned non-OK status: %d", resp.StatusCode)
		return
	}
	
	// Parse update info
	var updateInfo UpdateInfo
	if err := json.NewDecoder(resp.Body).Decode(&updateInfo); err != nil {
		log.Printf("Error parsing update response: %v", err)
		return
	}
	
	// Check if update is available
	if !updateInfo.Available {
		log.Println("No updates available")
		return
	}
	
	log.Printf("Update available! Current version: %s, Latest version: %s", 
		version, updateInfo.LatestVersion)
	log.Printf("Download URL: %s", updateInfo.DownloadURL)
	
	if updateInfo.ReleaseNotes != "" {
		log.Printf("Release notes: %s", updateInfo.ReleaseNotes)
	}
	
	// Handle automatic updates if configured
	if config.AutoUpdate || updateInfo.Mandatory {
		log.Println("Initiating automatic update...")
		downloadAndApplyUpdate(config, updateInfo)
	} else {
		log.Println("Automatic updates not enabled. Please update manually.")
	}
}

// Download and apply an update
func downloadAndApplyUpdate(config *Config, updateInfo UpdateInfo) {
	// Download the update to a temporary file
	log.Printf("Downloading update from %s", updateInfo.DownloadURL)
	
	// Create a temporary file to download to
	tempFile, err := os.CreateTemp("", "certcop-agent-update-*")
	if err != nil {
		log.Printf("Error creating temp file: %v", err)
		return
	}
	defer tempFile.Close()
	defer os.Remove(tempFile.Name())
	
	// Create secure client
	client := createSecureClient()
	client.Timeout = 5 * time.Minute // Longer timeout for downloads
	
	// Handle localhost case
	if strings.Contains(updateInfo.DownloadURL, "localhost") {
		tr := client.Transport.(*http.Transport)
		tr.TLSClientConfig.InsecureSkipVerify = true
	}
	
	// Download the update
	resp, err := client.Get(updateInfo.DownloadURL)
	if err != nil {
		log.Printf("Error downloading update: %v", err)
		return
	}
	defer resp.Body.Close()
	
	if resp.StatusCode != http.StatusOK {
		log.Printf("Download failed with status: %d", resp.StatusCode)
		return
	}
	
	// Save the downloaded file
	_, err = io.Copy(tempFile, resp.Body)
	if err != nil {
		log.Printf("Error saving update: %v", err)
		return
	}
	
	// Close the file to ensure all data is written
	tempFile.Close()
	
	// Make the downloaded file executable
	if runtime.GOOS != "windows" {
		err = os.Chmod(tempFile.Name(), 0755)
		if err != nil {
			log.Printf("Error making update executable: %v", err)
			return
		}
	}
	
	// Get the current executable path
	currentExePath, err := os.Executable()
	if err != nil {
		log.Printf("Error getting current executable path: %v", err)
		return
	}
	
	// Create backup of current executable
	backupPath := currentExePath + ".backup"
	err = os.Rename(currentExePath, backupPath)
	if err != nil {
		log.Printf("Error creating backup: %v", err)
		return
	}
	
	// Replace current executable with the new one
	err = os.Rename(tempFile.Name(), currentExePath)
	if err != nil {
		// Try to restore from backup if replacement fails
		log.Printf("Error replacing executable: %v", err)
		os.Rename(backupPath, currentExePath)
		return
	}
	
	log.Printf("Update to version %s successful! Restarting agent...", updateInfo.LatestVersion)
	
	// Report successful update
	reportAgentStatus(config, "", "updating", fmt.Sprintf("Updating to version %s", updateInfo.LatestVersion))
	
	// Restart the agent
	// This is platform-specific and may need adjustment
	if runtime.GOOS == "windows" {
		// On Windows, we might need to use different approach
		cmd := exec.Command(currentExePath, os.Args[1:]...)
		cmd.Start()
	} else {
		// On Unix-like systems we can use exec to replace the current process
		syscall.Exec(currentExePath, os.Args, os.Environ())
	}
	
	// Exit the current process
	os.Exit(0)
}

// Load agent configuration from file
func loadConfig(path string) (*Config, error) {
	file, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer file.Close()

	var config Config
	if err := json.NewDecoder(file).Decode(&config); err != nil {
		return nil, err
	}
	return &config, nil
}

// Create a secure HTTP client with proper TLS configuration
func createSecureClient() *http.Client {
	// Create a custom TLS configuration
	tlsConfig := &tls.Config{
		MinVersion: tls.VersionTLS12, // Enforce minimum TLS 1.2
		CipherSuites: []uint16{
			// Recommended secure cipher suites
			tls.TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384,
			tls.TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384,
			tls.TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305,
			tls.TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305,
			tls.TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256,
			tls.TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256,
		},
		PreferServerCipherSuites: true,
		InsecureSkipVerify:       false, // Never skip verification for API server
	}

	// Create transport with TLS config
	transport := &http.Transport{
		TLSClientConfig:   tlsConfig,
		ForceAttemptHTTP2: true,  // Prefer HTTP/2
		MaxIdleConns:      10,    // Reuse connections
		IdleConnTimeout:   30 * time.Second,
		TLSHandshakeTimeout: 10 * time.Second,
		DisableCompression: false, // Allow compression
	}

	// Create client with the transport
	return &http.Client{
		Transport: transport,
		Timeout:   30 * time.Second,
	}
}

// Register agent with the CertCop server
func registerAgent(config *Config) (string, error) {
	hostname, _ := os.Hostname()
	ipAddress := getLocalIP()

	data := map[string]interface{}{
		"apiKey":          config.ApiKey,
		"name":            config.AgentName,
		"version":         version,
		"os":              runtime.GOOS,
		"hostname":        hostname,
		"ipAddress":       ipAddress,
		"discoveryPaths":  config.DiscoveryPaths,
		"agentIdentifier": generateAgentIdentifier(hostname, ipAddress),
	}

	jsonData, err := json.Marshal(data)
	if err != nil {
		return "", err
	}

	// Create request with JSON body
	req, err := http.NewRequest("POST", 
		fmt.Sprintf("%s/api/agents/register", config.ServerURL), 
		strings.NewReader(string(jsonData)))
	if err != nil {
		return "", err
	}

	// Set headers for authentication and content type
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", config.ApiKey)
	req.Header.Set("User-Agent", fmt.Sprintf("CertCop-Agent/%s (%s; %s)", 
		version, runtime.GOOS, runtime.GOARCH))

	// Use secure client for TLS communication
	client := createSecureClient()
	
	// Handle special case for development servers with self-signed certs
	if strings.Contains(config.ServerURL, "localhost") || 
	   strings.Contains(config.ServerURL, "127.0.0.1") {
		log.Println("Warning: Detected localhost server, disabling certificate verification")
		tr := client.Transport.(*http.Transport)
		tr.TLSClientConfig.InsecureSkipVerify = true
	}
	
	// Execute request
	resp, err := client.Do(req)
	if err != nil {
		return "", fmt.Errorf("server connection error: %v", err)
	}
	defer resp.Body.Close()

	// Check response status
	if resp.StatusCode != http.StatusOK {
		bodyBytes := make([]byte, 1024)
		n, _ := resp.Body.Read(bodyBytes)
		return "", fmt.Errorf("server error: status=%d, body=%s", 
			resp.StatusCode, string(bodyBytes[:n]))
	}

	// Parse response
	var result struct {
		AgentID string `json:"agentId"`
		Status  string `json:"status"`
		Message string `json:"message"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err != nil {
		return "", fmt.Errorf("failed to decode response: %v", err)
	}

	if result.AgentID == "" {
		return "", fmt.Errorf("server did not return agent ID: %s", result.Message)
	}

	// Save the agent ID to a file for later use (including uninstallation)
	saveAgentID(result.AgentID)

	return result.AgentID, nil
}

// Generate a unique identifier for this agent
func generateAgentIdentifier(hostname, ipAddress string) string {
	machineID := hostname + "_" + ipAddress
	hash := sha256.Sum256([]byte(machineID))
	return fmt.Sprintf("%x", hash[:8]) // Return first 8 bytes of hash
}

// Send heartbeat to the server
func sendHeartbeat(config *Config, agentID string) error {
	hostname, _ := os.Hostname()
	ipAddress := getLocalIP()

	data := HeartbeatData{
		AgentID:    agentID,
		ApiKey:     config.ApiKey,
		Status:     "active",
		Version:    version,
		OS:         runtime.GOOS,
		Hostname:   hostname,
		IPAddress:  ipAddress,
		LastScanAt: time.Now().Format(time.RFC3339),
	}

	jsonData, err := json.Marshal(data)
	if err != nil {
		return err
	}

	// Create request
	req, err := http.NewRequest("POST", 
		fmt.Sprintf("%s/api/agents/heartbeat", config.ServerURL), 
		strings.NewReader(string(jsonData)))
	if err != nil {
		return err
	}

	// Set headers
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", config.ApiKey)
	req.Header.Set("User-Agent", fmt.Sprintf("CertCop-Agent/%s (%s; %s)", 
		version, runtime.GOOS, runtime.GOARCH))

	// Use secure client
	client := createSecureClient()
	
	// Handle special case for development servers
	if strings.Contains(config.ServerURL, "localhost") || 
	   strings.Contains(config.ServerURL, "127.0.0.1") {
		tr := client.Transport.(*http.Transport)
		tr.TLSClientConfig.InsecureSkipVerify = true
	}
	
	// Execute request
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("server connection error: %v", err)
	}
	defer resp.Body.Close()

	// Check response
	if resp.StatusCode != http.StatusOK {
		bodyBytes := make([]byte, 1024)
		n, _ := resp.Body.Read(bodyBytes)
		return fmt.Errorf("server error: status=%d, body=%s", 
			resp.StatusCode, string(bodyBytes[:n]))
	}

	return nil
}

// Heartbeat routine
func startHeartbeat(config *Config, agentID string) {
	ticker := time.NewTicker(time.Duration(30) * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			if err := sendHeartbeat(config, agentID); err != nil {
				log.Printf("Failed to send heartbeat: %v", err)
			} else {
				log.Println("Heartbeat sent successfully")
			}
		}
	}
}

// Discover certificates and report to server
func startCertificateDiscovery(config *Config, agentID string) {
	ticker := time.NewTicker(time.Duration(config.ScanInterval) * time.Minute)
	defer ticker.Stop()

	// Initial scan
	scanAndReportCertificates(config, agentID)

	// Periodic scans
	for {
		select {
		case <-ticker.C:
			scanAndReportCertificates(config, agentID)
		}
	}
}

// Scan for certificates and report to server
func scanAndReportCertificates(config *Config, agentID string) {
	log.Println("Starting certificate discovery scan...")

	var certificates []Certificate

	// Scan the configured discovery paths
	for _, host := range config.DiscoveryPaths {
		certs, err := scanHost(host, 443)
		if err != nil {
			log.Printf("Error scanning %s: %v", host, err)
			continue
		}
		certificates = append(certificates, certs...)
	}

	// Report discovered certificates to server
	if err := reportCertificates(config, agentID, certificates); err != nil {
		log.Printf("Failed to report certificates: %v", err)
	} else {
		log.Printf("Successfully reported %d certificates", len(certificates))
	}
}

// Scan a host for SSL certificates
func scanHost(host string, port int) ([]Certificate, error) {
	log.Printf("Scanning %s:%d for certificates", host, port)

	// Check if host is a CIDR network notation (e.g., 192.168.1.0/24)
	if strings.Contains(host, "/") {
		log.Printf("Detected CIDR notation, scanning network: %s", host)
		return scanNetwork(host, port)
	}

	// Add port if not already in host
	hostPort := host
	if !strings.Contains(host, ":") {
		hostPort = fmt.Sprintf("%s:%d", host, port)
	}

	// Connect with TLS
	conn, err := tls.Dial("tcp", hostPort, &tls.Config{
		InsecureSkipVerify: true, // Skip verification as we're just scanning
		ServerName:         host, // Set SNI for virtual hosts
	})
	if err != nil {
		return nil, fmt.Errorf("failed to connect: %v", err)
	}
	defer conn.Close()

	// Get certificate chain
	state := conn.ConnectionState()
	var certificates []Certificate

	for i, cert := range state.PeerCertificates {
		// Create SHA-256 fingerprint
		fingerprint := sha256Fingerprint(cert)
		
		// Extract DNS names for the certificate data
		if cert.DNSNames != nil && len(cert.DNSNames) > 0 {
			// DNS names will be added to certificate data later
		}
		
		// Format issuer and subject fields more comprehensively
		issuerStr := formatName(cert.Issuer)
		subjectStr := formatName(cert.Subject)
		
		certificate := Certificate{
			Domain:      host,
			Name:        cert.Subject.CommonName,
			IssuedBy:    issuerStr,
			IssuedTo:    subjectStr,
			ValidFrom:   cert.NotBefore,
			ValidTo:     cert.NotAfter,
			Fingerprint: fingerprint,
			Server:      host,
			// Add more data for depth 0 (leaf certificate)
			// For leaf certificates, include more detailed information
			CertificateData: getCertificateData(cert, i == 0),
		}
		
		certificates = append(certificates, certificate)
	}

	return certificates, nil
}

// Scan a network range specified in CIDR notation
func scanNetwork(cidr string, port int) ([]Certificate, error) {
	// Parse CIDR notation
	ip, ipnet, err := net.ParseCIDR(cidr)
	if err != nil {
		return nil, fmt.Errorf("invalid CIDR notation: %v", err)
	}
	
	var certificates []Certificate
	var mutex sync.Mutex
	var wg sync.WaitGroup
	
	// Limit concurrent scans with a semaphore
	semaphore := make(chan struct{}, 50) // Max 50 concurrent scans
	
	// Iterate through all IPs in the CIDR range
	for ip := ip.Mask(ipnet.Mask); ipnet.Contains(ip); incrementIP(ip) {
		ipStr := ip.String()
		
		// Skip network and broadcast addresses for IPv4
		if ip.To4() != nil {
			// Skip if last octet is 0 (network) or 255 (broadcast)
			// This is a simplification - proper broadcast calculation should be done 
			// based on network mask
			lastOctet := ip.To4()[3]
			if lastOctet == 0 || lastOctet == 255 {
				continue
			}
		}
		
		wg.Add(1)
		semaphore <- struct{}{} // Acquire semaphore
		
		go func(ipStr string) {
			defer wg.Done()
			defer func() { <-semaphore }() // Release semaphore
			
			// Try to scan this host with a short timeout
			certResults, err := scanHostWithTimeout(ipStr, port, 2*time.Second)
			if err != nil {
				log.Printf("Error scanning %s: %v", ipStr, err)
				return
			}
			
			// If we found certificates, add them to our results
			if len(certResults) > 0 {
				mutex.Lock()
				certificates = append(certificates, certResults...)
				mutex.Unlock()
				log.Printf("Found %d certificates on %s", len(certResults), ipStr)
			}
		}(ipStr)
	}
	
	wg.Wait()
	return certificates, nil
}

// Increment IP address by 1
func incrementIP(ip net.IP) {
	for j := len(ip) - 1; j >= 0; j-- {
		ip[j]++
		if ip[j] > 0 {
			break
		}
	}
}

// Scan host with a timeout
func scanHostWithTimeout(host string, port int, timeout time.Duration) ([]Certificate, error) {
	// Create a channel to signal completion
	done := make(chan struct{})
	var certs []Certificate
	var err error
	
	// Start a goroutine to do the scan
	go func() {
		certs, err = scanSpecificHost(host, port)
		close(done)
	}()
	
	// Wait for either completion or timeout
	select {
	case <-done:
		return certs, err
	case <-time.After(timeout):
		return nil, fmt.Errorf("scan timed out after %s", timeout)
	}
}

// Scan a specific host (without CIDR handling)
func scanSpecificHost(host string, port int) ([]Certificate, error) {
	// Add port if not already in host
	hostPort := host
	if !strings.Contains(host, ":") {
		hostPort = fmt.Sprintf("%s:%d", host, port)
	}
	
	// Try to establish connection first
	d := net.Dialer{Timeout: 1 * time.Second}
	conn, err := d.Dial("tcp", hostPort)
	if err != nil {
		return nil, err
	}
	conn.Close()
	
	// Connect with TLS
	tlsConfig := &tls.Config{
		InsecureSkipVerify: true,
		ServerName:         strings.Split(host, ":")[0], // Set SNI
	}
	
	tlsConn, err := tls.DialWithDialer(&d, "tcp", hostPort, tlsConfig)
	if err != nil {
		return nil, err
	}
	defer tlsConn.Close()
	
	// Get certificate chain
	state := tlsConn.ConnectionState()
	var certificates []Certificate
	
	for i, cert := range state.PeerCertificates {
		// Create SHA-256 fingerprint
		fingerprint := sha256Fingerprint(cert)
		
		certificate := Certificate{
			Domain:      host,
			Name:        cert.Subject.CommonName,
			IssuedBy:    formatName(cert.Issuer),
			IssuedTo:    formatName(cert.Subject),
			ValidFrom:   cert.NotBefore,
			ValidTo:     cert.NotAfter,
			Fingerprint: fingerprint,
			Server:      host,
			CertificateData: getCertificateData(cert, i == 0),
		}
		
		certificates = append(certificates, certificate)
	}
	
	return certificates, nil
}

// Format name from a pkix.Name struct
func formatName(name pkix.Name) string {
	result := ""
	if name.CommonName != "" {
		result = "CN=" + name.CommonName
	}
	
	// Add Organization if available
	if len(name.Organization) > 0 {
		if result != "" {
			result += ", "
		}
		result += "O=" + strings.Join(name.Organization, "/")
	}
	
	return result
}

// Create SHA-256 fingerprint of certificate
func sha256Fingerprint(cert *x509.Certificate) string {
	sum := sha256.Sum256(cert.Raw)
	return fmt.Sprintf("%x", sum)
}

// Get additional certificate data
func getCertificateData(cert *x509.Certificate, isLeaf bool) map[string]interface{} {
	data := map[string]interface{}{
		"version":          cert.Version,
		"serialNumber":     cert.SerialNumber.String(),
		"signatureAlgo":    cert.SignatureAlgorithm.String(),
		"publicKeyAlgo":    cert.PublicKeyAlgorithm.String(),
	}
	
	// For leaf certificates, include more detailed information
	if isLeaf {
		// Extract key type and size
		keyType, keyBits := getPublicKeyInfo(cert)
		data["keyType"] = keyType
		data["keyBits"] = keyBits
		
		// Add Subject Alternative Names
		if len(cert.DNSNames) > 0 {
			data["dnsNames"] = cert.DNSNames
		}
		
		if len(cert.IPAddresses) > 0 {
			ips := make([]string, 0, len(cert.IPAddresses))
			for _, ip := range cert.IPAddresses {
				ips = append(ips, ip.String())
			}
			data["ipAddresses"] = ips
		}
		
		// Add authority and subject key identifiers if present
		if len(cert.AuthorityKeyId) > 0 {
			data["authorityKeyId"] = fmt.Sprintf("%x", cert.AuthorityKeyId)
		}
		
		if len(cert.SubjectKeyId) > 0 {
			data["subjectKeyId"] = fmt.Sprintf("%x", cert.SubjectKeyId)
		}
		
		// Check for Extended Key Usage
		if len(cert.ExtKeyUsage) > 0 {
			extKeyUsage := make([]string, 0, len(cert.ExtKeyUsage))
			for _, usage := range cert.ExtKeyUsage {
				extKeyUsage = append(extKeyUsage, extKeyUsageToString(usage))
			}
			data["extendedKeyUsage"] = extKeyUsage
		}
	}
	
	return data
}

// Get public key type and size from certificate
func getPublicKeyInfo(cert *x509.Certificate) (string, int) {
	switch pub := cert.PublicKey.(type) {
	case *rsa.PublicKey:
		return "RSA", pub.N.BitLen()
	case *ecdsa.PublicKey:
		return "ECDSA", pub.Curve.Params().BitSize
	case ed25519.PublicKey:
		return "Ed25519", 256
	default:
		return "Unknown", 0
	}
}

// Convert ExtKeyUsage to string
func extKeyUsageToString(usage x509.ExtKeyUsage) string {
	switch usage {
	case x509.ExtKeyUsageAny:
		return "Any"
	case x509.ExtKeyUsageServerAuth:
		return "ServerAuth"
	case x509.ExtKeyUsageClientAuth:
		return "ClientAuth"
	case x509.ExtKeyUsageCodeSigning:
		return "CodeSigning"
	case x509.ExtKeyUsageEmailProtection:
		return "EmailProtection"
	case x509.ExtKeyUsageIPSECEndSystem:
		return "IPSECEndSystem"
	case x509.ExtKeyUsageIPSECTunnel:
		return "IPSECTunnel"
	case x509.ExtKeyUsageIPSECUser:
		return "IPSECUser"
	case x509.ExtKeyUsageTimeStamping:
		return "TimeStamping"
	case x509.ExtKeyUsageOCSPSigning:
		return "OCSPSigning"
	case x509.ExtKeyUsageMicrosoftServerGatedCrypto:
		return "MicrosoftServerGatedCrypto"
	case x509.ExtKeyUsageNetscapeServerGatedCrypto:
		return "NetscapeServerGatedCrypto"
	case x509.ExtKeyUsageMicrosoftCommercialCodeSigning:
		return "MicrosoftCommercialCodeSigning"
	case x509.ExtKeyUsageMicrosoftKernelCodeSigning:
		return "MicrosoftKernelCodeSigning"
	default:
		return fmt.Sprintf("Unknown(%d)", usage)
	}
}

// Report discovered certificates to the server
func reportCertificates(config *Config, agentID string, certificates []Certificate) error {
	// Prepare request data
	data := map[string]interface{}{
		"agentId":      agentID,
		"apiKey":       config.ApiKey,
		"certificates": certificates,
		"scanTime":     time.Now().Format(time.RFC3339),
		"agentVersion": version,
	}

	// Marshal to JSON
	jsonData, err := json.Marshal(data)
	if err != nil {
		return fmt.Errorf("error marshaling certificate data: %v", err)
	}

	// Check for large payload size
	if len(jsonData) > 10*1024*1024 { // 10MB limit
		log.Printf("Warning: Large payload (%d bytes), splitting into chunks", len(jsonData))
		return sendCertificatesInChunks(config, agentID, certificates)
	}

	// Create request
	req, err := http.NewRequest("POST", 
		fmt.Sprintf("%s/api/agents/certificates", config.ServerURL), 
		strings.NewReader(string(jsonData)))
	if err != nil {
		return err
	}

	// Set headers
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-API-Key", config.ApiKey)
	req.Header.Set("User-Agent", fmt.Sprintf("CertCop-Agent/%s (%s; %s)", 
		version, runtime.GOOS, runtime.GOARCH))

	// Use secure client
	client := createSecureClient()
	client.Timeout = 120 * time.Second // Longer timeout for certificate uploads
	
	// Handle special case for development servers
	if strings.Contains(config.ServerURL, "localhost") || 
	   strings.Contains(config.ServerURL, "127.0.0.1") {
		tr := client.Transport.(*http.Transport)
		tr.TLSClientConfig.InsecureSkipVerify = true
	}
	
	// Execute request
	resp, err := client.Do(req)
	if err != nil {
		return fmt.Errorf("server connection error: %v", err)
	}
	defer resp.Body.Close()

	// Check response
	if resp.StatusCode != http.StatusOK {
		bodyBytes := make([]byte, 1024)
		n, _ := resp.Body.Read(bodyBytes)
		return fmt.Errorf("server error: status=%d, body=%s", 
			resp.StatusCode, string(bodyBytes[:n]))
	}

	// Parse response for additional details
	var result struct {
		Status  string `json:"status"`
		Message string `json:"message"`
		Results struct {
			Added   int `json:"added"`
			Updated int `json:"updated"`
			Skipped int `json:"skipped"`
			Errors  int `json:"errors"`
		} `json:"results"`
	}

	if err := json.NewDecoder(resp.Body).Decode(&result); err == nil {
		log.Printf("Certificate upload results - Added: %d, Updated: %d, Skipped: %d, Errors: %d",
			result.Results.Added, result.Results.Updated, result.Results.Skipped, result.Results.Errors)
	}

	return nil
}

// Send certificates in smaller chunks to handle large scan results
func sendCertificatesInChunks(config *Config, agentID string, certificates []Certificate) error {
	const chunkSize = 50 // Send 50 certificates at a time
	
	totalCerts := len(certificates)
	chunks := (totalCerts + chunkSize - 1) / chunkSize // Ceiling division
	
	log.Printf("Sending %d certificates in %d chunks", totalCerts, chunks)
	
	for i := 0; i < chunks; i++ {
		start := i * chunkSize
		end := start + chunkSize
		if end > totalCerts {
			end = totalCerts
		}
		
		chunk := certificates[start:end]
		log.Printf("Sending chunk %d/%d with %d certificates", i+1, chunks, len(chunk))
		
		// Prepare chunk data
		data := map[string]interface{}{
			"agentId":      agentID,
			"apiKey":       config.ApiKey,
			"certificates": chunk,
			"scanTime":     time.Now().Format(time.RFC3339),
			"chunkInfo": map[string]interface{}{
				"chunkNumber": i + 1,
				"totalChunks": chunks,
				"chunkSize":   len(chunk),
				"totalCerts":  totalCerts,
			},
		}
		
		// Marshal and send
		jsonData, err := json.Marshal(data)
		if err != nil {
			return fmt.Errorf("error marshaling chunk %d: %v", i+1, err)
		}
		
		// Create and configure request
		req, err := http.NewRequest("POST", 
			fmt.Sprintf("%s/api/agents/certificates", config.ServerURL), 
			strings.NewReader(string(jsonData)))
		if err != nil {
			return err
		}
		
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-API-Key", config.ApiKey)
		req.Header.Set("X-Chunk-Number", fmt.Sprintf("%d", i+1))
		req.Header.Set("X-Total-Chunks", fmt.Sprintf("%d", chunks))
		
		// Use secure client with longer timeout
		client := createSecureClient()
		client.Timeout = 60 * time.Second
		
		// Handle localhost case
		if strings.Contains(config.ServerURL, "localhost") {
			tr := client.Transport.(*http.Transport)
			tr.TLSClientConfig.InsecureSkipVerify = true
		}
		
		// Send chunk
		resp, err := client.Do(req)
		if err != nil {
			log.Printf("Error sending chunk %d: %v", i+1, err)
			continue // Try next chunk
		}
		
		if resp.StatusCode != http.StatusOK {
			log.Printf("Error status %d for chunk %d", resp.StatusCode, i+1)
		}
		
		resp.Body.Close()
		
		// Small delay between chunks to avoid overwhelming server
		time.Sleep(1 * time.Second)
	}
	
	log.Printf("Completed sending all %d chunks", chunks)
	return nil
}

// Get local IP address
func getLocalIP() string {
	addrs, err := net.InterfaceAddrs()
	if err != nil {
		return ""
	}
	
	for _, address := range addrs {
		if ipnet, ok := address.(*net.IPNet); ok && !ipnet.IP.IsLoopback() {
			if ipnet.IP.To4() != nil {
				return ipnet.IP.String()
			}
		}
	}
	
	return ""
}