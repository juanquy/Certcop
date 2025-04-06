//go:build !windows
// +build !windows

package main

// Dummy implementation of launchWindowsUI for non-Windows platforms
func launchWindowsUI() bool {
	return false
}