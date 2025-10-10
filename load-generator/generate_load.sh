#!/bin/bash

echo "Starting load generator..."
echo "Press Ctrl+C to stop"

while true; do
    # Normal requests
    for i in {1..10}; do
        curl -s http://localhost:8080/ > /dev/null &
        curl -s http://localhost:8080/api/data > /dev/null &
    done
    
    # Occasional slow requests
    if [ $((RANDOM % 5)) -eq 0 ]; then
        curl -s http://localhost:8080/api/slow > /dev/null &
    fi
    
    # Occasional error-prone requests
    if [ $((RANDOM % 3)) -eq 0 ]; then
        curl -s http://localhost:8080/api/error > /dev/null &
    fi
    
    # Business transactions
    if [ $((RANDOM % 2)) -eq 0 ]; then
        curl -s http://localhost:8080/api/order > /dev/null &
    fi
    
    sleep 1
done
