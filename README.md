# HappyWholeHuman

A NestJS monorepo project using microservices architecture, Redis for inter-service communication, and MongoDB for data storage.

## Prerequisites
- **Node.js** v20 or above
- **npm** v9 or above
- **Redis** v4.7.0 or above (local or remote)
- **MongoDB** v6.15.0 or above (local or remote)

## Getting Started

### 1. Clone the Repository
```sh
git clone <repo-url>
cd happywholehuman
```

### 2. Install Dependencies
```sh
npm install
```

### 3. Environment Variables
- Copy the example environment file:
  ```sh
  cp .env.example .env
  ```
- Open `.env` and fill in all required secrets and configuration values. See `.env.example` for details and required fields.
- **Never commit your `.env` file to source control.** It contains sensitive information such as database credentials, API keys, and secrets.
- If you are unsure about a value, refer to the comments in `.env.example` or ask the project maintainer.

### 4. Redis Installation
- **Windows:** Download and install Redis from https://github.com/microsoftarchive/redis/releases
- **macOS:**
  ```sh
  brew install redis
  brew services start redis
  ```
- **Linux:**
  ```sh
  sudo apt-get install redis-server
  sudo systemctl start redis
  ```

### 5. MongoDB Installation
- Download and install MongoDB from https://www.mongodb.com/try/download/community
- Start MongoDB service as per your OS instructions.

## Running the Project Locally
To run all microservices locally:
```sh
npm run start:micro
```

## Build Commands
To build the project:
```sh
npm run build
```

## Directory Structure
- `apps/` - Microservices
- `libs/` - Shared libraries
- `logs/` - Log files


## Troubleshooting
- Ensure Redis and MongoDB are running and accessible.
- Check `.env` configuration for correct connection strings and required secrets.
- For dependency issues, carefully review the error messages and resolve conflicts manually. Avoid using `--force` unless absolutely necessary and understand the risks.
- If you see errors related to missing environment variables, double-check your `.env` file and ensure all required fields are filled in.

## License
MIT

## Security Warning
Your `.env` file contains sensitive secrets and credentials. Never share or commit this file. Always use `.env.example` for sharing configuration requirements.

## Contact
For help, contact the project maintainer or refer to this README.
