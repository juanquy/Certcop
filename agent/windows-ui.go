//go:build windows
// +build windows

package main

import (
	"crypto/tls"
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"time"
	"unsafe"

	"golang.org/x/sys/windows"
)

// Windows API constants
const (
	MB_OK                = 0x00000000
	MB_ICONINFORMATION   = 0x00000040
	MB_ICONEXCLAMATION   = 0x00000030
	MB_YESNO             = 0x00000004
	MB_ICONQUESTION      = 0x00000020
	IDYES                = 6
	IDNO                 = 7
	
	ES_PASSWORD          = 0x0020
	WS_VISIBLE           = 0x10000000
	WS_CHILD             = 0x40000000
	WS_OVERLAPPED        = 0x00000000
	WS_CAPTION           = 0x00C00000
	WS_SYSMENU           = 0x00080000
	WS_MINIMIZEBOX       = 0x00020000
	WS_EX_CLIENTEDGE     = 0x00000200
	WS_EX_CONTROLPARENT  = 0x00010000
	WS_EX_APPWINDOW      = 0x00040000
	CW_USEDEFAULT        = 0x80000000
	COLOR_WINDOW         = 5
	COLOR_BTNFACE        = 15
	SW_SHOWDEFAULT       = 10
	SW_SHOW              = 5
	
	// Controls
	BS_PUSHBUTTON        = 0x00000000
	BS_DEFPUSHBUTTON     = 0x00000001
	CBS_DROPDOWN         = 0x0002
	SS_CENTER            = 0x00000001
	WM_CLOSE             = 0x0010
	WM_COMMAND           = 0x0111
	BN_CLICKED           = 0
	WM_DESTROY           = 0x0002
)

// Windows API functions
var (
	user32               = windows.NewLazySystemDLL("user32.dll")
	kernel32             = windows.NewLazySystemDLL("kernel32.dll")
	
	messageBox           = user32.NewProc("MessageBoxW")
	postQuitMessage      = user32.NewProc("PostQuitMessage")
	registerClassEx      = user32.NewProc("RegisterClassExW")
	createWindowEx       = user32.NewProc("CreateWindowExW")
	defWindowProc        = user32.NewProc("DefWindowProcW")
	dispatchMessage      = user32.NewProc("DispatchMessageW")
	translateMessage     = user32.NewProc("TranslateMessage")
	getMessage           = user32.NewProc("GetMessageW")
	loadCursor           = user32.NewProc("LoadCursorW")
	loadIcon             = user32.NewProc("LoadIconW")
	showWindow           = user32.NewProc("ShowWindow")
	updateWindow         = user32.NewProc("UpdateWindow")
	postMessage          = user32.NewProc("PostMessageW")
	getWindowText        = user32.NewProc("GetWindowTextW")
	getWindowTextLength  = user32.NewProc("GetWindowTextLengthW")
	setWindowText        = user32.NewProc("SetWindowTextW")
	destroyWindow        = user32.NewProc("DestroyWindow")
	getModuleHandle      = kernel32.NewProc("GetModuleHandleW")
)

// WNDCLASSEX structure
type WNDCLASSEX struct {
	Size       uint32
	Style      uint32
	WndProc    uintptr
	ClsExtra   int32
	WndExtra   int32
	Instance   windows.Handle
	Icon       windows.Handle
	Cursor     windows.Handle
	Background windows.Handle
	MenuName   *uint16
	ClassName  *uint16
	IconSm     windows.Handle
}

// MSG structure
type MSG struct {
	Hwnd    windows.Handle
	Message uint32
	WParam  uintptr
	LParam  uintptr
	Time    uint32
	Pt      POINT
}

// POINT structure
type POINT struct {
	X, Y int32
}

// Constants for our UI
const (
	IDC_APIKEY_EDIT      = 101
	IDC_SERVER_EDIT      = 102
	IDC_START_BUTTON     = 103
	IDC_SAVE_BUTTON      = 104
	IDC_STATUS_LABEL     = 105
	WINDOW_WIDTH         = 450
	WINDOW_HEIGHT        = 300
)

var (
	hwndApiKeyEdit   windows.Handle
	hwndServerEdit   windows.Handle
	hwndStartButton  windows.Handle
	hwndSaveButton   windows.Handle
	hwndStatusLabel  windows.Handle
	windowHwnd       windows.Handle
	
	agentRunning    = false
	agentConfig     *Config
	serverHostname  string
	serverPort      string
)

// Launch UI for configuration
func launchWindowsUI() bool {
	// First check whether the CLI args were sufficient
	if *apiKey != "" && *serverURL != "" {
		return false // Skip UI and continue with CLI args
	}
	
	if runtime.GOOS != "windows" {
		return false // Skip UI on non-Windows systems
	}
	
	// Try to load config first
	var err error
	agentConfig, err = loadConfig(*configPath)
	if err != nil || agentConfig.ApiKey == "" || agentConfig.ApiKey == "YOUR_API_KEY_HERE" {
		// Need UI to configure
		log.Println("Configuration needed, launching UI...")
	} else if *apiKey == "" && *serverURL == "" {
		// If CLI args were not provided but config is good, use config
		*apiKey = agentConfig.ApiKey
		*serverURL = agentConfig.ServerURL
		return false // Skip UI and continue with config
	} else {
		// Skip UI
		return false
	}
	
	// Get local IP for default server suggestion
	localIP := getLocalIP()
	
	// Detect network info
	if serverHostname == "" {
		serverHostname = detectCertCopServer(localIP)
	}
	
	// Initialize UI
	initializeUI(localIP, serverHostname)
	return true
}

// Detect CertCop server using multiple discovery methods
func detectCertCopServer(localIP string) string {
	// Known server ports to check
	knownPorts := []string{"3000", "3001", "80", "443"}
	
	// Step 1: Try cloud endpoint first
	cloudEndpoint := "certcop.freshbest.ai"
	log.Printf("Checking cloud endpoint: %s", cloudEndpoint)
	for _, port := range []string{"443", "80"} {
		protocol := "https"
		if port == "80" {
			protocol = "http"
		}
		
		// Try to connect to the cloud endpoint
		url := fmt.Sprintf("%s://%s:%s/api/status", protocol, cloudEndpoint, port)
		client := &http.Client{
			Timeout: 2 * time.Second,
		}
		
		resp, err := client.Get(url)
		if err == nil {
			resp.Body.Close()
			log.Printf("Connected to cloud endpoint: %s", url)
			serverPort = port
			return cloudEndpoint
		}
	}
	
	// Step 2: Check localhost (for development or local installs)
	log.Printf("Checking localhost...")
	for _, port := range knownPorts {
		if checkTCPConnection("localhost", port) {
			// Verify it's a CertCop server with a quick API check
			if verifyCertCopServer("localhost", port) {
				log.Printf("Found CertCop server on localhost:%s", port)
				serverPort = port
				return "localhost"
			}
		}
	}
	
	// Step 3: Check LAN IPs
	// Extract network base from local IP
	log.Printf("Scanning local network for CertCop servers...")
	ipParts := net.ParseIP(localIP).To4()
	if ipParts == nil || ipParts[0] == 127 {
		log.Printf("Invalid local IP or loopback address: %s", localIP)
		return "localhost" // Fall back to localhost for invalid IPs
	}
	
	// Get all local interfaces and try their networks
	interfaces, err := net.Interfaces()
	if err == nil {
		// For each network interface
		for _, iface := range interfaces {
			// Skip loopback and non-up interfaces
			if iface.Flags&net.FlagLoopback != 0 || iface.Flags&net.FlagUp == 0 {
				continue
			}
			
			addrs, err := iface.Addrs()
			if err != nil {
				continue
			}
			
			// For each IP address on this interface
			for _, addr := range addrs {
				ipnet, ok := addr.(*net.IPNet)
				if !ok {
					continue
				}
				
				// Skip non-IPv4 addresses
				ip4 := ipnet.IP.To4()
				if ip4 == nil {
					continue
				}
				
				// Skip loopback addresses
				if ip4[0] == 127 {
					continue
				}
				
				// Determine the subnet
				baseIP := fmt.Sprintf("%d.%d.%d.", ip4[0], ip4[1], ip4[2])
				log.Printf("Scanning subnet: %s0/24", baseIP)
				
				// Scan the subnet more efficiently - check common server IPs first
				// Check 1-20, then check in batches
				
				// First check common server addresses
				for i := 1; i <= 20; i++ {
					host := baseIP + fmt.Sprintf("%d", i)
					for _, port := range knownPorts {
						if checkTCPConnection(host, port) {
							if verifyCertCopServer(host, port) {
								log.Printf("Found CertCop server on %s:%s", host, port)
								serverPort = port
								return host
							}
						}
					}
				}
				
				// Then check remaining addresses (21-254) with a small random sample
				// to avoid excessive scanning
				for batch := 0; batch < 3; batch++ {
					start := 21 + batch*40
					end := start + 39
					if end > 254 {
						end = 254
					}
					
					for i := start; i <= end; i++ {
						// Check every 5th IP to reduce scan time
						if i%5 != 0 {
							continue
						}
						
						host := baseIP + fmt.Sprintf("%d", i)
						for _, port := range knownPorts {
							if checkTCPConnection(host, port) {
								if verifyCertCopServer(host, port) {
									log.Printf("Found CertCop server on %s:%s", host, port)
									serverPort = port
									return host
								}
							}
						}
					}
				}
			}
		}
	}
	
	// Step 4: If we reach here, try common IP addresses for servers
	commonIPs := []string{"192.168.1.1", "192.168.1.100", "192.168.1.101", "192.168.1.200", 
	                      "192.168.0.1", "192.168.0.100", "10.0.0.1", "10.0.0.100"}
	
	for _, host := range commonIPs {
		for _, port := range knownPorts {
			if checkTCPConnection(host, port) {
				if verifyCertCopServer(host, port) {
					log.Printf("Found CertCop server on %s:%s", host, port)
					serverPort = port
					return host
				}
			}
		}
	}
	
	// Step 5: Nothing found, default return
	log.Printf("No CertCop server found automatically, using default")
	return "localhost"
}

// Verify that the endpoint is actually a CertCop server
func verifyCertCopServer(host, port string) bool {
	// Construct URL for server verification
	url := fmt.Sprintf("http://%s:%s/api/status", host, port)
	if port == "443" {
		url = fmt.Sprintf("https://%s/api/status", host)
	}
	
	// Try to connect with a short timeout
	client := &http.Client{
		Timeout: 1 * time.Second,
		Transport: &http.Transport{
			TLSClientConfig: &tls.Config{
				InsecureSkipVerify: true, // Skip certificate validation for discovery
			},
		},
	}
	
	resp, err := client.Get(url)
	if err != nil {
		return false
	}
	defer resp.Body.Close()
	
	// Read response body
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return false
	}
	
	// Check for CertCop signature in response
	if strings.Contains(string(body), "CertCop") {
		return true
	}
	
	// Check for API server signature
	if strings.Contains(string(body), "API") && strings.Contains(string(body), "status") {
		return true
	}
	
	return false
}

// Check TCP connection to host:port
func checkTCPConnection(host, port string) bool {
	conn, err := net.DialTimeout("tcp", host+":"+port, 100*time.Millisecond)
	if err != nil {
		return false
	}
	conn.Close()
	return true
}

// Initialize the Windows UI
func initializeUI(localIP, serverHost string) {
	// Set up the window class
	className, _ := windows.UTF16PtrFromString("CertCopAgentConfig")
	
	// Get module handle
	hInstance, _, _ := getModuleHandle.Call(0)
	
	// Standard cursors
	IDC_ARROW := 32512
	hCursor, _, _ := loadCursor.Call(0, uintptr(IDC_ARROW))
	
	// Set up window class
	wcx := WNDCLASSEX{
		Size:       uint32(unsafe.Sizeof(WNDCLASSEX{})),
		Style:      0,
		WndProc:    windows.NewCallback(wndProc),
		ClsExtra:   0,
		WndExtra:   0,
		Instance:   windows.Handle(hInstance),
		Icon:       0,
		Cursor:     windows.Handle(hCursor),
		Background: windows.Handle(COLOR_BTNFACE + 1),
		MenuName:   nil,
		ClassName:  className,
		IconSm:     0,
	}
	
	// Register the window class
	registerClassEx.Call(uintptr(unsafe.Pointer(&wcx)))
	
	// Create window
	windowTitle, _ := windows.UTF16PtrFromString("CertCop Agent Configuration")
	
	style := WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX
	
	var hwMain uintptr
	hwMain, _, _ = createWindowEx.Call(
		WS_EX_CLIENTEDGE|WS_EX_CONTROLPARENT|WS_EX_APPWINDOW,
		uintptr(unsafe.Pointer(className)),
		uintptr(unsafe.Pointer(windowTitle)),
		uintptr(style),
		CW_USEDEFAULT,
		CW_USEDEFAULT,
		WINDOW_WIDTH,
		WINDOW_HEIGHT,
		0,
		0,
		hInstance,
		0,
	)
	windowHwnd = windows.Handle(hwMain)
	
	// Create server URL edit control
	serverLabel, _ := windows.UTF16PtrFromString("Server URL:")
	createWindowEx.Call(
		0,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("STATIC"))),
		uintptr(unsafe.Pointer(serverLabel)),
		WS_CHILD|WS_VISIBLE|SS_CENTER,
		20,
		30,
		100,
		25,
		uintptr(windowHwnd),
		0,
		hInstance,
		0,
	)
	
	// Default server URL
	defaultServer := "http://" + serverHost
	if serverPort != "" {
		defaultServer += ":" + serverPort
	} else if serverHost == "localhost" {
		defaultServer += ":3000"
	}
	
	serverEditText, _ := windows.UTF16PtrFromString(defaultServer)
	var hwTemp uintptr
	hwTemp, _, _ = createWindowEx.Call(
		WS_EX_CLIENTEDGE,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("EDIT"))),
		uintptr(unsafe.Pointer(serverEditText)),
		WS_CHILD|WS_VISIBLE,
		130,
		30,
		280,
		25,
		uintptr(windowHwnd),
		IDC_SERVER_EDIT,
		hInstance,
		0,
	)
	hwndServerEdit = windows.Handle(hwTemp)
	
	// Create API key edit control
	apiKeyLabel, _ := windows.UTF16PtrFromString("API Key:")
	createWindowEx.Call(
		0,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("STATIC"))),
		uintptr(unsafe.Pointer(apiKeyLabel)),
		WS_CHILD|WS_VISIBLE|SS_CENTER,
		20,
		80,
		100,
		25,
		uintptr(windowHwnd),
		0,
		hInstance,
		0,
	)
	
	// Use existing API key if available
	apiKeyText := ""
	if agentConfig != nil && agentConfig.ApiKey != "" && agentConfig.ApiKey != "YOUR_API_KEY_HERE" {
		apiKeyText = agentConfig.ApiKey
	}
	
	apiKeyEdit, _ := windows.UTF16PtrFromString(apiKeyText)
	var hwApiKeyEdit uintptr
	hwApiKeyEdit, _, _ = createWindowEx.Call(
		WS_EX_CLIENTEDGE,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("EDIT"))),
		uintptr(unsafe.Pointer(apiKeyEdit)),
		WS_CHILD|WS_VISIBLE,
		130,
		80,
		280,
		25,
		uintptr(windowHwnd),
		IDC_APIKEY_EDIT,
		hInstance,
		0,
	)
	hwndApiKeyEdit = windows.Handle(hwApiKeyEdit)
	
	// Create status label
	statusText, _ := windows.UTF16PtrFromString("Enter your API key and server URL to start the agent.")
	var hwTemp2 uintptr
	hwTemp2, _, _ = createWindowEx.Call(
		0,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("STATIC"))),
		uintptr(unsafe.Pointer(statusText)),
		WS_CHILD|WS_VISIBLE|SS_CENTER,
		20,
		130,
		410,
		25,
		uintptr(windowHwnd),
		IDC_STATUS_LABEL,
		hInstance,
		0,
	)
	hwndStatusLabel = windows.Handle(hwTemp2)
	
	// Create save button
	saveButtonText, _ := windows.UTF16PtrFromString("Save Configuration")
	var hwTemp3 uintptr
	hwTemp3, _, _ = createWindowEx.Call(
		0,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("BUTTON"))),
		uintptr(unsafe.Pointer(saveButtonText)),
		WS_CHILD|WS_VISIBLE|BS_PUSHBUTTON,
		80,
		180,
		140,
		40,
		uintptr(windowHwnd),
		IDC_SAVE_BUTTON,
		hInstance,
		0,
	)
	hwndSaveButton = windows.Handle(hwTemp3)
	
	// Create start button
	startButtonText, _ := windows.UTF16PtrFromString("Start Agent")
	var hwTemp4 uintptr
	hwTemp4, _, _ = createWindowEx.Call(
		0,
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("BUTTON"))),
		uintptr(unsafe.Pointer(startButtonText)),
		WS_CHILD|WS_VISIBLE|BS_DEFPUSHBUTTON,
		240,
		180,
		140,
		40,
		uintptr(windowHwnd),
		IDC_START_BUTTON,
		hInstance,
		0,
	)
	hwndStartButton = windows.Handle(hwTemp4)
	
	// Show the window
	showWindow.Call(uintptr(windowHwnd), SW_SHOW)
	updateWindow.Call(uintptr(windowHwnd))
	
	// Message loop
	var msg MSG
	for {
		ret, _, _ := getMessage.Call(
			uintptr(unsafe.Pointer(&msg)),
			0,
			0,
			0,
		)
		
		if ret == 0 {
			break
		}
		
		translateMessage.Call(uintptr(unsafe.Pointer(&msg)))
		dispatchMessage.Call(uintptr(unsafe.Pointer(&msg)))
	}
}

// Window procedure
func wndProc(hwnd windows.Handle, msg uint32, wParam, lParam uintptr) uintptr {
	switch msg {
	case WM_COMMAND:
		id := int(wParam & 0xffff)
		notification := int(wParam >> 16)
		
		if id == IDC_SAVE_BUTTON && notification == BN_CLICKED {
			// Save button clicked
			saveAgentConfiguration(hwnd)
			return 0
		} else if id == IDC_START_BUTTON && notification == BN_CLICKED {
			// Start button clicked
			startAgent(hwnd)
			return 0
		}
		
	case WM_DESTROY:
		postQuitMessage.Call(0)
		return 0
	}
	
	ret, _, _ := defWindowProc.Call(
		uintptr(hwnd),
		uintptr(msg),
		wParam,
		lParam,
	)
	
	return ret
}

// Get text from edit control
func getWindowTextString(hwnd windows.Handle) string {
	// Get length first
	len, _, _ := getWindowTextLength.Call(uintptr(hwnd))
	if len == 0 {
		return ""
	}
	
	// Allocate buffer
	buf := make([]uint16, len+1)
	
	// Get text
	getWindowText.Call(
		uintptr(hwnd),
		uintptr(unsafe.Pointer(&buf[0])),
		len+1,
	)
	
	return windows.UTF16ToString(buf)
}

// Set text for label/edit control
func setWindowTextString(hwnd windows.Handle, text string) {
	ptr, _ := windows.UTF16PtrFromString(text)
	setWindowText.Call(
		uintptr(hwnd),
		uintptr(unsafe.Pointer(ptr)),
	)
}

// Save agent configuration
func saveAgentConfiguration(hwnd windows.Handle) {
	// Get values from UI
	serverURLValue := getWindowTextString(hwndServerEdit)
	apiKeyValue := getWindowTextString(hwndApiKeyEdit)
	
	// Validate
	if serverURLValue == "" || apiKeyValue == "" {
		messageBox.Call(
			uintptr(hwnd),
			uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Please enter both server URL and API key."))),
			uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Validation Error"))),
			MB_OK|MB_ICONEXCLAMATION,
		)
		return
	}
	
	// Create directory for config if it doesn't exist
	configDir := filepath.Dir(*configPath)
	if configDir != "." {
		if err := os.MkdirAll(configDir, 0755); err != nil {
			showError(hwnd, fmt.Sprintf("Error creating config directory: %v", err))
			return
		}
	}
	
	// Create or update the config
	config := Config{
		ServerURL:      serverURLValue,
		ApiKey:         apiKeyValue,
		AgentName:      "certcop-agent-" + getLocalIP(),
		ScanInterval:   60,
		DiscoveryPaths: []string{"localhost", getLocalIP() + "/24"},
		ScanPorts:      []int{443, 8443, 4443},
		LogLevel:       "info",
		AutoUpdate:     true,
		UpdateChannel:  "stable",
	}
	
	// Marshal to JSON
	jsonData, err := json.MarshalIndent(config, "", "  ")
	if err != nil {
		showError(hwnd, fmt.Sprintf("Error serializing config: %v", err))
		return
	}
	
	// Write to file
	if err := os.WriteFile(*configPath, jsonData, 0644); err != nil {
		showError(hwnd, fmt.Sprintf("Error writing config file: %v", err))
		return
	}
	
	// Update status
	setWindowTextString(hwndStatusLabel, "Configuration saved successfully.")
	
	// Show success message
	messageBox.Call(
		uintptr(hwnd),
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Configuration saved successfully."))),
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Success"))),
		MB_OK|MB_ICONINFORMATION,
	)
	
	// Set these for the agent - access the globals directly
	*serverURL = serverURLValue
	*apiKey = apiKeyValue
}

// Show error message
func showError(hwnd windows.Handle, message string) {
	messageBox.Call(
		uintptr(hwnd),
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr(message))),
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Error"))),
		MB_OK|MB_ICONEXCLAMATION,
	)
}

// Start the agent from the UI
func startAgent(hwnd windows.Handle) {
	// Get values from UI
	serverURLValue := getWindowTextString(hwndServerEdit)
	apiKeyValue := getWindowTextString(hwndApiKeyEdit)
	
	// Validate
	if serverURLValue == "" || apiKeyValue == "" {
		messageBox.Call(
			uintptr(hwnd),
			uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Please enter both server URL and API key."))),
			uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Validation Error"))),
			MB_OK|MB_ICONEXCLAMATION,
		)
		return
	}
	
	// Ask if they want to minimize or close
	ret, _, _ := messageBox.Call(
		uintptr(hwnd),
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("The agent will start now. Do you want to close the configuration window?"))),
		uintptr(unsafe.Pointer(windows.StringToUTF16Ptr("Start Agent"))),
		MB_YESNO|MB_ICONQUESTION,
	)
	
	// Set for the agent - access the globals directly
	*serverURL = serverURLValue
	*apiKey = apiKeyValue
	
	// Update status
	setWindowTextString(hwndStatusLabel, "Agent starting...")
	
	// Close window if requested
	if ret == IDYES {
		// Post WM_DESTROY to close window
		destroyWindow.Call(uintptr(hwnd))
	}
}