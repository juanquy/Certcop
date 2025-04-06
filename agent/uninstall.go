package main

import (
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
)

// uninstallAgent handles the uninstall process for the agent
// It notifies the server, stops and removes service, and cleans up files
func uninstallAgent() error {
	// Try to load config to get server URL and API key
	config, err := loadConfig(*configPath)
	if err != nil {
		log.Printf("Warning: Could not load config: %v", err)
		// Continue uninstallation even if config can't be loaded
	}

	// If we have a valid config, try to notify the server about uninstallation
	if config != nil && config.ServerURL != "" && config.ApiKey != "" {
		log.Println("Notifying server about uninstallation...")
		
		// Extract agent ID from local storage if possible
		agentID := readAgentID()
		
		// Report to server
		if agentID != "" {
			reportAgentStatus(config, agentID, "uninstalling", "Agent is being uninstalled")
			log.Println("Server notified about uninstallation")
		} else {
			log.Println("Warning: Could not find agent ID for server notification")
		}
	}

	// Platform-specific uninstallation steps
	if runtime.GOOS == "windows" {
		return uninstallWindows()
	} else {
		return uninstallLinux()
	}
}

// readAgentID attempts to read the stored agent ID from the local storage
func readAgentID() string {
	// Determine the path where agent ID might be stored
	idFilePath := "agent-id.txt"
	
	// On Windows, check Program Files location
	if runtime.GOOS == "windows" {
		progFiles := os.Getenv("PROGRAMFILES")
		if progFiles != "" {
			altPath := filepath.Join(progFiles, "CertCop", "agent-id.txt")
			if _, err := os.Stat(altPath); err == nil {
				idFilePath = altPath
			}
		}
	} else {
		// On Linux, check /etc/certcop
		altPath := "/etc/certcop/agent-id.txt"
		if _, err := os.Stat(altPath); err == nil {
			idFilePath = altPath
		}
	}
	
	// Try to read the file
	data, err := os.ReadFile(idFilePath)
	if err != nil {
		return ""
	}
	
	return strings.TrimSpace(string(data))
}

// uninstallWindows handles Windows-specific uninstallation
func uninstallWindows() error {
	log.Println("Performing Windows uninstallation...")
	
	// 1. Stop and remove Windows service if it exists
	log.Println("Stopping and removing service...")
	
	// Check if the service exists by trying to query its status
	cmd := exec.Command("sc", "query", "CertCopAgent")
	if err := cmd.Run(); err == nil {
		// Service exists, try to stop it
		stopCmd := exec.Command("sc", "stop", "CertCopAgent")
		_ = stopCmd.Run() // Ignore errors, as the service might already be stopped
		
		// Delete the service
		deleteCmd := exec.Command("sc", "delete", "CertCopAgent")
		if err := deleteCmd.Run(); err != nil {
			log.Printf("Warning: Failed to delete Windows service: %v", err)
			// Continue with uninstallation
		} else {
			log.Println("Windows service removed successfully")
		}
	} else {
		log.Println("Windows service not found, skipping removal")
	}
	
	// 2. Clean up installation directory
	progFiles := os.Getenv("PROGRAMFILES")
	if progFiles == "" {
		progFiles = "C:\\Program Files"
	}
	
	installDir := filepath.Join(progFiles, "CertCop")
	if _, err := os.Stat(installDir); err == nil {
		log.Printf("Removing installation directory: %s", installDir)
		if err := os.RemoveAll(installDir); err != nil {
			log.Printf("Warning: Failed to remove installation directory: %v", err)
			// Continue with uninstallation
		}
	}
	
	// 3. Remove startup entries
	// This is best handled by the installer's uninstall process
	
	log.Println("Windows uninstallation completed")
	return nil
}

// uninstallLinux handles Linux-specific uninstallation
func uninstallLinux() error {
	log.Println("Performing Linux uninstallation...")
	
	// 1. Stop and disable systemd service if it exists
	log.Println("Stopping and disabling service...")
	
	// Check if systemd is available
	if _, err := exec.LookPath("systemctl"); err == nil {
		// Check if our service exists
		checkCmd := exec.Command("systemctl", "status", "certcop-agent")
		if err := checkCmd.Run(); err == nil {
			// Service exists, stop and disable it
			stopCmd := exec.Command("systemctl", "stop", "certcop-agent")
			_ = stopCmd.Run() // Ignore errors, as service might already be stopped
			
			disableCmd := exec.Command("systemctl", "disable", "certcop-agent")
			_ = disableCmd.Run()
			
			log.Println("Service stopped and disabled")
		} else {
			log.Println("Systemd service not found, skipping")
		}
		
		// Remove service file
		serviceFile := "/etc/systemd/system/certcop-agent.service"
		if _, err := os.Stat(serviceFile); err == nil {
			if err := os.Remove(serviceFile); err != nil {
				log.Printf("Warning: Failed to remove service file: %v", err)
			} else {
				log.Println("Service file removed")
				
				// Reload systemd
				reloadCmd := exec.Command("systemctl", "daemon-reload")
				_ = reloadCmd.Run()
			}
		}
	}
	
	// 2. Remove binary and configuration
	log.Println("Removing agent files...")
	
	// Common installation locations
	installLocations := []string{
		"/opt/certcop",
		"/etc/certcop",
		"/var/log/certcop",
		"/usr/local/bin/certcop-agent",
	}
	
	for _, location := range installLocations {
		if _, err := os.Stat(location); err == nil {
			log.Printf("Removing: %s", location)
			if err := os.RemoveAll(location); err != nil {
				log.Printf("Warning: Failed to remove %s: %v", location, err)
			}
		}
	}
	
	// 3. Remove user if it exists
	log.Println("Checking for certcop user...")
	checkUserCmd := exec.Command("id", "certcop")
	if err := checkUserCmd.Run(); err == nil {
		// User exists, try to remove it
		log.Println("Removing certcop user...")
		delUserCmd := exec.Command("userdel", "certcop")
		if err := delUserCmd.Run(); err != nil {
			log.Printf("Warning: Failed to remove user: %v", err)
		} else {
			log.Println("User removed successfully")
		}
	}
	
	log.Println("Linux uninstallation completed")
	return nil
}

// Implementation for saving agent ID to a file
// We'll call this during agent registration
func saveAgentID(agentID string) {
	// Determine appropriate location to save the ID
	var idFilePath string
	
	if runtime.GOOS == "windows" {
		// On Windows, prefer Program Files
		progFiles := os.Getenv("PROGRAMFILES")
		if progFiles != "" {
			dir := filepath.Join(progFiles, "CertCop")
			os.MkdirAll(dir, 0755) // Ensure directory exists
			idFilePath = filepath.Join(dir, "agent-id.txt")
		} else {
			idFilePath = "agent-id.txt" // Fallback to current directory
		}
	} else {
		// On Linux, use /etc/certcop
		if _, err := os.Stat("/etc/certcop"); err == nil {
			idFilePath = "/etc/certcop/agent-id.txt"
		} else {
			idFilePath = "agent-id.txt" // Fallback to current directory
		}
	}
	
	// Save the agent ID
	err := os.WriteFile(idFilePath, []byte(agentID), 0600)
	if err != nil {
		log.Printf("Warning: Could not save agent ID: %v", err)
	}
}