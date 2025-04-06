#!/bin/bash

# CertCop Agent Build Script
# This script builds the CertCop agent for Linux and Windows

echo "Building CertCop Agent..."

# Ensure build directory exists
BUILD_DIR="./build"
mkdir -p $BUILD_DIR

# Set version
VERSION="1.1.0"

# Build for Linux (64-bit)
echo "Building Linux amd64 binary..."
GOOS=linux GOARCH=amd64 go build -ldflags="-X main.version=$VERSION" -o $BUILD_DIR/certcop-agent-linux-amd64 main.go dummy-ui.go uninstall.go

if [ $? -eq 0 ]; then
    echo "✓ Linux build successful: $BUILD_DIR/certcop-agent-linux-amd64"
else
    echo "✗ Linux build failed"
    exit 1
fi

# Build for Windows (64-bit)
echo "Building Windows amd64 binary..."
GOOS=windows GOARCH=amd64 go build -ldflags="-X main.version=$VERSION" -o $BUILD_DIR/certcop-agent-windows-amd64.exe main.go windows-ui.go uninstall.go

if [ $? -eq 0 ]; then
    echo "✓ Windows build successful: $BUILD_DIR/certcop-agent-windows-amd64.exe"
else
    echo "✗ Windows build failed"
    exit 1
fi

echo "All builds completed successfully!"
echo
echo "Linux binary: $BUILD_DIR/certcop-agent-linux-amd64"
echo "Windows binary: $BUILD_DIR/certcop-agent-windows-amd64.exe"
echo
echo "To use these binaries, copy them to the appropriate location and run with:"
echo "  Linux: ./certcop-agent-linux-amd64 --config agent-config.json"
echo "  Windows: certcop-agent-windows-amd64.exe --config agent-config.json"