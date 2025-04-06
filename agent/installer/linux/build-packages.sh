#!/bin/bash
#
# Build DEB and RPM packages for CertCop Agent
#

set -e

# Configuration
VERSION="1.1.0"
RELEASE="1"
MAINTAINER="CertCop <support@certcop.freshbest.ai>"
DESCRIPTION="CertCop Agent - SSL/TLS Certificate Discovery and Monitoring"
HOMEPAGE="https://certcop.freshbest.ai"
LICENSE="Proprietary"

# Directory structure
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BUILD_DIR="$SCRIPT_DIR/build"
DEB_DIR="$SCRIPT_DIR/deb"
RPM_DIR="$SCRIPT_DIR/rpm"
AGENT_BIN="$SCRIPT_DIR/../../build/certcop-agent-linux-amd64"

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Ensure FPM is available
if ! command_exists fpm; then
    echo "FPM (Effing Package Management) is required but not installed."
    echo "Install with: gem install fpm"
    exit 1
fi

# Ensure agent binary exists
if [ ! -f "$AGENT_BIN" ]; then
    echo "Agent binary not found at: $AGENT_BIN"
    echo "Please build the agent first."
    exit 1
fi

# Create build directory structure
mkdir -p "$BUILD_DIR/opt/certcop/bin"
mkdir -p "$BUILD_DIR/etc/certcop"
mkdir -p "$BUILD_DIR/etc/systemd/system"
mkdir -p "$BUILD_DIR/usr/local/bin"
mkdir -p "$BUILD_DIR/var/log/certcop"

# Copy files
cp "$AGENT_BIN" "$BUILD_DIR/opt/certcop/bin/certcop-agent"
cp "$SCRIPT_DIR/sample-agent-config.json" "$BUILD_DIR/etc/certcop/agent-config.json"
cp "$SCRIPT_DIR/certcop-agent.service" "$BUILD_DIR/etc/systemd/system/"

# Create symlink
ln -sf /opt/certcop/bin/certcop-agent "$BUILD_DIR/usr/local/bin/certcop-agent"

# Set permissions
chmod 755 "$BUILD_DIR/opt/certcop/bin/certcop-agent"
chmod 600 "$BUILD_DIR/etc/certcop/agent-config.json"

# Create directories for packages
mkdir -p "$DEB_DIR"
mkdir -p "$RPM_DIR"

# Build DEB package
echo "Building DEB package..."
fpm -s dir -t deb \
    -C "$BUILD_DIR" \
    --name certcop-agent \
    --version "$VERSION" \
    --architecture amd64 \
    --maintainer "$MAINTAINER" \
    --description "$DESCRIPTION" \
    --url "$HOMEPAGE" \
    --license "$LICENSE" \
    --vendor "CertCop" \
    --before-install "$SCRIPT_DIR/deb/before-install.sh" \
    --after-install "$SCRIPT_DIR/deb/after-install.sh" \
    --before-remove "$SCRIPT_DIR/deb/before-remove.sh" \
    --after-remove "$SCRIPT_DIR/deb/after-remove.sh" \
    --deb-user root \
    --deb-group root \
    --deb-no-default-config-files \
    --depends 'curl' \
    --depends 'ca-certificates' \
    --deb-systemd "$SCRIPT_DIR/certcop-agent.service" \
    -p "$DEB_DIR/certcop-agent_VERSION_ARCH.deb" \
    .

# Build RPM package
echo "Building RPM package..."
fpm -s dir -t rpm \
    -C "$BUILD_DIR" \
    --name certcop-agent \
    --version "$VERSION" \
    --iteration "$RELEASE" \
    --architecture x86_64 \
    --maintainer "$MAINTAINER" \
    --description "$DESCRIPTION" \
    --url "$HOMEPAGE" \
    --license "$LICENSE" \
    --vendor "CertCop" \
    --before-install "$SCRIPT_DIR/rpm/before-install.sh" \
    --after-install "$SCRIPT_DIR/rpm/after-install.sh" \
    --before-remove "$SCRIPT_DIR/rpm/before-remove.sh" \
    --after-remove "$SCRIPT_DIR/rpm/after-remove.sh" \
    --rpm-user root \
    --rpm-group root \
    --depends 'curl' \
    --depends 'ca-certificates' \
    -p "$RPM_DIR/certcop-agent-VERSION-RELEASE.ARCH.rpm" \
    .

echo "Build complete."
echo "DEB package: $DEB_DIR/certcop-agent_${VERSION}_amd64.deb"
echo "RPM package: $RPM_DIR/certcop-agent-${VERSION}-${RELEASE}.x86_64.rpm"