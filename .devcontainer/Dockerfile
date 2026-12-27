# Debian-based image — Cursor/VS Code server needs glibc (Alpine/musl fails to install it).
FROM node:26.15.1-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends \
    ca-certificates \
    git \
    openssh-client \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /workspaces/nihilplus

EXPOSE 5173
