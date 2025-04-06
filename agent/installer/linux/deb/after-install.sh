#!/bin/bash

# Enable the service
systemctl daemon-reload
systemctl enable certcop-agent.service

echo "CertCop Agent has been installed."
echo "Please update /etc/certcop/agent-config.json with your API key."
echo "Then start the service with: sudo systemctl start certcop-agent"
