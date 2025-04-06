#!/bin/bash

# Create certcop user if it doesn't exist
if ! id -u certcop &>/dev/null; then
    useradd -r -s /bin/false -d /opt/certcop -c "CertCop Agent Service Account" certcop
fi

# Create required directories
mkdir -p /opt/certcop/bin
mkdir -p /etc/certcop
mkdir -p /var/log/certcop

# Set correct permissions
chown -R certcop:certcop /opt/certcop
chown -R certcop:certcop /etc/certcop
chown -R certcop:certcop /var/log/certcop
chmod 750 /etc/certcop
