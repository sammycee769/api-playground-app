#!/bin/bash
echo "🚀 Starting API Playground..."
echo ""

# Start backend
echo "Starting backend on port 4000..."
cd backend && npm install --silent && npm start &
BACKEND_PID=$!

sleep 2

# Start frontend
echo "Starting frontend on port 3000..."
cd ../frontend && npm install --silent && npm start &
FRONTEND_PID=$!

echo ""
echo "✅ API Playground running!"
echo "   Frontend: http://localhost:3000"
echo "   Backend:  http://localhost:4000"
echo ""
echo "Press Ctrl+C to stop both servers."

# Wait and cleanup
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait
