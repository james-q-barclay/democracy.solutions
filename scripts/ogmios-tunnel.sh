#!/bin/bash
# Ogmios SSH Tunnel to Beast
# Creates persistent tunnel to Cardano Ogmios on Beast
#
# Usage: ./scripts/ogmios-tunnel.sh
# Stop: Ctrl+C or kill the process

echo "Creating SSH tunnel to Beast Ogmios..."
echo "Ogmios will be available at: ws://localhost:1337"
echo "Press Ctrl+C to stop"
echo ""

ssh -N -L 1337:localhost:1337 beast
