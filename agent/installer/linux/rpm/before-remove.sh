#!/bin/bash

# Stop service
systemctl stop certcop-agent.service || true
systemctl disable certcop-agent.service || true
