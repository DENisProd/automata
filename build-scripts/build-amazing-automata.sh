#!/bin/bash
# Build script for amazing-automata (nodejs)
set -e

echo "Building amazing-automata..."

cd "/Users/denis/Documents/Programming/Hackathon/amazing-automata"

echo "Running: npm install"
npm install
echo "Command completed successfully"

echo "Running: npm run build"
npm run build
echo "Command completed successfully"

echo "Running: npm start"
npm start
echo "Command completed successfully"

echo "amazing-automata built successfully!"
