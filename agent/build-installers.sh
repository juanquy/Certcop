#!/bin/bash
#
# CertCop Agent - Build All Installers
# This script builds the agent and creates installers for all platforms
# Version 1.1.0
#

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}"
echo "  ______           __  ______            "
echo " / ____/__  _____/ /_/ ____/___  ____  "
echo "/ /   / _ \/ ___/ __/ /   / __ \/ __ \ "
echo "/ /___/  __/ /  / /_/ /___/ /_/ / /_/ / "
echo "\____/\___/_/   \__/\____/\____/ .___/  "
echo "                              /_/       "
echo -e "${NC}"
echo "CertCop Agent Installer Builder - Version 1.1.0"
echo "======================================================"
echo

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="${SCRIPT_DIR}/build"
INSTALLER_DIR="${SCRIPT_DIR}/installer"
VERSION="1.1.0"

# Get arguments
SKIP_BUILD=false
SKIP_WINDOWS=false
SKIP_LINUX=false

# Parse command line arguments
while [[ $# -gt 0 ]]; do
    case "$1" in
        --skip-build)
            SKIP_BUILD=true
            shift
            ;;
        --skip-windows)
            SKIP_WINDOWS=true
            shift
            ;;
        --skip-linux)
            SKIP_LINUX=true
            shift
            ;;
        --help)
            echo "Usage: $0 [OPTIONS]"
            echo "Options:"
            echo "  --skip-build     Skip building the agent binaries"
            echo "  --skip-windows   Skip building Windows installer"
            echo "  --skip-linux     Skip building Linux installers"
            echo "  --help           Show this help message"
            exit 0
            ;;
        *)
            echo -e "${RED}Unknown option: $1${NC}"
            echo "Use --help for usage information."
            exit 1
            ;;
    esac
done

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to display error and exit
error_exit() {
    echo -e "${RED}Error: $1${NC}" >&2
    exit 1
}

# Check for required tools
echo -e "${YELLOW}[1/5] Checking for required tools...${NC}"

# Check for Go
if ! command_exists go; then
    error_exit "Go is not installed. Please install Go to build the agent."
fi

GO_VERSION=$(go version | awk '{print $3}' | sed 's/go//')
echo -e "  - Go: ${GREEN}installed${NC} (version $GO_VERSION)"

# Check if we're skipping the Windows installer
if [ "$SKIP_WINDOWS" = false ]; then
    # Check if we have tools for Windows build
    if ! command_exists iscc && ! [ -f "/usr/bin/iscc" ] && ! [ -f "/usr/local/bin/iscc" ]; then
        echo -e "  - Inno Setup Compiler (iscc): ${YELLOW}not found${NC}"
        echo -e "    ${YELLOW}Windows installer will not be built.${NC}"
        echo -e "    To install on Debian/Ubuntu: sudo apt-get install innoextract wine"
        echo "    Then download and install Inno Setup using wine."
        SKIP_WINDOWS=true
    else
        echo -e "  - Inno Setup Compiler (iscc): ${GREEN}installed${NC}"
    fi
fi

# Check if we're skipping the Linux packages
if [ "$SKIP_LINUX" = false ]; then
    # Check if we have tools for Linux packages
    if ! command_exists fpm; then
        echo -e "  - FPM (Effing Package Management): ${YELLOW}not found${NC}"
        echo -e "    ${YELLOW}Linux packages will not be built.${NC}"
        echo -e "    To install: gem install fpm"
        SKIP_LINUX=true
    else
        echo -e "  - FPM: ${GREEN}installed${NC} (version $(fpm --version))"
    fi
fi

# Create directories
mkdir -p "$BUILD_DIR"
mkdir -p "${INSTALLER_DIR}/output"

# Build the agent binaries
if [ "$SKIP_BUILD" = false ]; then
    echo -e "${YELLOW}[2/5] Building agent binaries...${NC}"
    
    # Build Linux agent
    echo "Building Linux agent..."
    GOOS=linux GOARCH=amd64 go build -o "$BUILD_DIR/certcop-agent-linux-amd64" main.go dummy-ui.go
    chmod +x "$BUILD_DIR/certcop-agent-linux-amd64"
    echo -e "  - Linux agent: ${GREEN}built successfully${NC}"
    
    # Build Windows agent
    echo "Building Windows agent..."
    GOOS=windows GOARCH=amd64 go build -o "$BUILD_DIR/certcop-agent-windows-amd64.exe" main.go windows-ui.go
    echo -e "  - Windows agent: ${GREEN}built successfully${NC}"
else
    echo -e "${YELLOW}[2/5] Skipping binary build (--skip-build specified)${NC}"
    
    # Verify binaries exist
    if [ ! -f "$BUILD_DIR/certcop-agent-linux-amd64" ]; then
        error_exit "Linux agent binary not found. Please build it first or remove --skip-build."
    fi
    
    if [ ! -f "$BUILD_DIR/certcop-agent-windows-amd64.exe" ]; then
        error_exit "Windows agent binary not found. Please build it first or remove --skip-build."
    fi
fi

# Copy binaries to installer directories
echo -e "${YELLOW}[3/5] Preparing installer files...${NC}"

# Copy Linux binary
cp "$BUILD_DIR/certcop-agent-linux-amd64" "${INSTALLER_DIR}/linux/"
chmod +x "${INSTALLER_DIR}/linux/install.sh"
chmod +x "${INSTALLER_DIR}/linux/build-packages.sh"

# Make all installer scripts executable
find "${INSTALLER_DIR}" -name "*.sh" -exec chmod +x {} \;

# Build Windows installer
if [ "$SKIP_WINDOWS" = false ]; then
    echo -e "${YELLOW}[4/5] Building Windows installer...${NC}"
    
    # Copy Windows binary to installer directory
    cp "$BUILD_DIR/certcop-agent-windows-amd64.exe" "${INSTALLER_DIR}/windows/"
    
    # Create NSIS installer with wine and NSIS
    cd "${INSTALLER_DIR}/windows"
    iscc certcop-agent-setup.iss || error_exit "Failed to build Windows installer"
    
    # Move the installer to output directory
    mv certcop-agent-setup.exe "${INSTALLER_DIR}/output/certcop-agent-${VERSION}-setup.exe"
    
    echo -e "  - Windows installer: ${GREEN}built successfully${NC}"
    echo -e "    ${INSTALLER_DIR}/output/certcop-agent-${VERSION}-setup.exe"
else
    echo -e "${YELLOW}[4/5] Skipping Windows installer (--skip-windows specified)${NC}"
fi

# Build Linux packages
if [ "$SKIP_LINUX" = false ]; then
    echo -e "${YELLOW}[5/5] Building Linux packages...${NC}"
    
    # Build packages
    cd "${INSTALLER_DIR}/linux"
    ./build-packages.sh || error_exit "Failed to build Linux packages"
    
    # Copy packages to output directory
    cp "${INSTALLER_DIR}/linux/deb/certcop-agent_${VERSION}_amd64.deb" "${INSTALLER_DIR}/output/"
    cp "${INSTALLER_DIR}/linux/rpm/certcop-agent-${VERSION}-1.x86_64.rpm" "${INSTALLER_DIR}/output/"
    
    # Create self-extracting installer
    echo "Creating self-extracting installer..."
    cd "${INSTALLER_DIR}/linux"
    makeself --gzip --current --target /tmp/certcop-agent . \
        "${INSTALLER_DIR}/output/certcop-agent-${VERSION}-linux-installer.sh" \
        "CertCop Agent ${VERSION} Installer" \
        ./install.sh
    
    echo -e "  - Linux packages: ${GREEN}built successfully${NC}"
    echo -e "    DEB: ${INSTALLER_DIR}/output/certcop-agent_${VERSION}_amd64.deb"
    echo -e "    RPM: ${INSTALLER_DIR}/output/certcop-agent-${VERSION}-1.x86_64.rpm"
    echo -e "    Self-extracting: ${INSTALLER_DIR}/output/certcop-agent-${VERSION}-linux-installer.sh"
else
    echo -e "${YELLOW}[5/5] Skipping Linux packages (--skip-linux specified)${NC}"
fi

echo
echo -e "${GREEN}====== Build Complete ======${NC}"
echo "All installer files are available in: ${INSTALLER_DIR}/output/"
echo

# List generated files
if [ -d "${INSTALLER_DIR}/output" ]; then
    echo "Generated files:"
    ls -lh "${INSTALLER_DIR}/output/"
fi

echo
echo "To upload installers to the CertCop server, use the Agent Releases page."
echo