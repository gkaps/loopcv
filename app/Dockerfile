# Use an official lightweight Node.js image.
FROM node:24-alpine

# Enable corepack (yarn v4)
RUN corepack enable
RUN apk add --no-cache libc6-compat

# Set the working directory in the container.
WORKDIR /usr/src/app

# Copy package.json yarn.lock and pnpm-lock files
COPY package*.json yarn.lock* pnpm-lock.yaml* ./

RUN echo 'nodeLinker: "node-modules"' > ./.yarnrc.yml
RUN \
    if [ -f yarn.lock ]; then yarn install --immutable; \
    elif [ -f package-lock.json ]; then npm ci; \
    elif [ -f pnpm-lock.yaml ]; then corepack enable pnpm && pnpm i --frozen-lockfile; \
    else echo "Lockfile not found." && exit 1; \
    fi

# Install dependencies.
RUN yarn

# Copy the rest of the source code.
COPY . .

# Build the project (assuming tsc is configured to output to the 'dist' folder)
RUN yarn build

# Expose the port (make sure this matches your config; here we assume 3000)
EXPOSE 3000

# Start the application.
CMD ["yarn", "start"]