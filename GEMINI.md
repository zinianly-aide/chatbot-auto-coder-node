# GEMINI.md

## Project Overview

This project is a "Chatbot Auto Coder" system that can automatically generate and execute programming tasks based on natural language descriptions. It is a monorepo composed of three main parts:

*   **Frontend:** A React-based user interface built with Vite. It allows users to interact with the system and view task execution results.
*   **Backend:** A Node.js server using Express. It receives user requests, calls a Large Language Model (LLM) to break down tasks, executes task steps, and manages task status.
*   **MCP (Model Context Protocol):** A browser navigation tool built with Node.js, Express, and Puppeteer. It is used for web browsing, interacting with external websites, and performing browser automation tasks.

## Building and Running

### Environment Requirements

*   Node.js (>= 16.0.0)
*   npm

### Installation

To install the dependencies for all services, run the following commands from the project root:

```bash
cd frontend && npm install
cd ../backend && npm install
cd ../mcp && npm install
cd ..
```

### Running the Application

There are two ways to run the application:

**1. One-Click Start (Recommended)**

A shell script is provided to start all services at once.

```bash
./start-all.sh
```

**2. Manual Start**

You can also start each service individually in separate terminal windows.

*   **Start the MCP service:**

    ```bash
    cd mcp
    npm start
    ```

*   **Start the Backend service:**

    ```bash
    cd backend
    npm start
    ```

*   **Start the Frontend service:**

    ```bash
    cd frontend
    npm run dev
    ```

### Accessing the Application

*   **Frontend:** [http://localhost:5173](http://localhost:5173)
*   **Backend API:** [http://localhost:8001](http://localhost:8001)
*   **MCP Service:** [http://localhost:9000](http://localhost:9000)

## Development Conventions

*   **Code Style:** The project uses Prettier for code formatting. It is recommended to use a Prettier extension in your editor to automatically format code on save.
*   **Linting:** The frontend project uses ESLint for linting. You can run `npm run lint` in the `frontend` directory to check for linting errors.
*   **Testing:** The frontend project uses Vitest for testing. You can run `npm run test` in the `frontend` directory to run the tests.
*   **Dependencies:** Dependencies are managed separately for each service in their respective `package.json` files.
*   **Environment Variables:** The backend service uses a `.env` file for configuration. A `.env.example` file is provided in the `backend` directory. Copy this file to `.env` and fill in the required values.
