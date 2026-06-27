# Engineering Sandbox Generator

An interactive command-line training sandbox and repository generator for Docker, Kubernetes, Helm, Terraform, Git, Linux, and GraphQL with simulated debugging scenarios, muscle memory drills, and AI-powered interview preparation.

## Features

- **Interactive Terminal Simulator**: Run diagnostic commands, break systems, and restore them.
- **AI Technical Mentor**: Built-in AI-powered mentor chatbot to guide your debugging intuition (powered by Gemini 3.5 Flash).
- **Interactive Scenarios**: Play real-world infrastructure failure scenarios (broken Docker network bridges, Kubernetes pods in crash loop, Helm rollbacks).
- **Local Express Backend**: Integrates React SPA frontend with Express server APIs.

## Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure API Key:**
   Set your `GEMINI_API_KEY` environment variable or create a `.env` file in the root directory:
   ```bash
   GEMINI_API_KEY="your-api-key-here"
   ```

3. **Start the local server:**
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.
