
# She Plays UK — Development Guide

## Purpose

This document defines the standard local development
and preview process for She Plays UK.

## Prerequisites

- Visual Studio Code
- Git
- Python 3
- A modern web browser
- A local copy of the website repository

## Branch Management

- Production branch: main
- Architecture development branch: feature/site-structure

Always verify the active branch before making changes.

    git status

Do not make development changes directly on main.

## Local Development Environment

Open the repository in Visual Studio Code.

Open two terminals:

- Terminal 1: Local web server
- Terminal 2: Git commands and development tasks

### Start the Local Server

From the repository root, run:

    python -m http.server 8000 --bind 127.0.0.1

Open the following address in a browser:

    http://127.0.0.1:8000/

The local server is restricted to the current computer.

External services, including map tiles and postcode
lookups, require an internet connection.

### Preview Changes

1. Make changes on the development branch.
2. Save the modified files.
3. Refresh the local website.
4. Verify the expected behaviour.
5. Check the browser console for errors.

Use Ctrl + F5 if cached resources prevent changes
from appearing.

### Stop the Local Server

Select the terminal running the server and press Ctrl + C.

Restart the server using the original start command
when required.

## Development Workflow

1. Select an approved Kanban ticket.
2. Confirm its acceptance criteria.
3. Verify the active development branch.
4. Implement the required changes.
5. Preview changes locally.
6. Review changes using git diff.
7. Complete acceptance and regression testing.
8. Commit the approved changes.
9. Update the Kanban ticket.

## Production Protection

Local file changes do not automatically affect production.

Production deployments must follow the approved
release process.

Do not merge development changes into main without
explicit release approval.

Following a successful production synchronisation
and deployment workflow, update the local main branch
before running checks that depend on current
production data:

    git switch main
    git pull --ff-only upstream main

Ensure any outstanding development changes are
safely committed or otherwise preserved before
switching branches.

## Troubleshooting

### Website Does Not Load

Confirm the local server is running and that the
browser is using the correct local address.

### Changes Are Not Visible

Save the modified files and perform a hard refresh.

### Club Database Does Not Load

Confirm data/clubs.json exists and is accessible
through the local web server.

### Map Does Not Load

Check the internet connection and browser developer
tools for failed requests.

Cancelled map tile requests are not necessarily
defects if the map renders correctly.
