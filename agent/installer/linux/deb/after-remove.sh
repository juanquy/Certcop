#!/bin/bash

# Reload systemd config
systemctl daemon-reload

echo "CertCop Agent has been removed."
echo "Configuration files in /etc/certcop and logs in /var/log/certcop have been retained."
echo "To completely remove, use: sudo rm -rf /etc/certcop /var/log/certcop"
