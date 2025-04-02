#!/bin/bash

# gitsetup.sh - Script to configure and push a Git repository to GitHub
# Created for CertCop project

# Set text colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}============================================${NC}"
echo -e "${BLUE}      GitHub Repository Setup Script        ${NC}"
echo -e "${BLUE}============================================${NC}"

# Check if we're in a git repository
if [ ! -d ".git" ]; then
  echo -e "${RED}Error: Not in a git repository. Please run this script from the root of your git repository.${NC}"
  exit 1
fi

# Set GitHub username
GITHUB_USERNAME="juanquy"
echo -e "${GREEN}Using GitHub username: $GITHUB_USERNAME${NC}"

echo -e "${YELLOW}Please enter your GitHub email:${NC}"
read GITHUB_EMAIL

echo -e "${YELLOW}Repository name [CertCop]:${NC}"
read REPO_NAME
REPO_NAME=${REPO_NAME:-CertCop}

echo -e "${YELLOW}Repository description [Certificate monitoring and management system]:${NC}"
read REPO_DESCRIPTION
REPO_DESCRIPTION=${REPO_DESCRIPTION:-"Certificate monitoring and management system"}

echo -e "${YELLOW}Do you want to use SSH (recommended) or HTTPS for GitHub? [ssh/https] (default: ssh):${NC}"
read PROTOCOL
PROTOCOL=${PROTOCOL:-ssh}

# Configure git with user information
echo -e "\n${GREEN}Configuring Git user information...${NC}"
git config user.name "$GITHUB_USERNAME"
git config user.email "$GITHUB_EMAIL"

# Check for changes and commit if needed
echo -e "\n${GREEN}Checking for changes to commit...${NC}"
if git status --porcelain | grep -q '^??'; then
  echo -e "${YELLOW}There are untracked files. Do you want to add them? [Y/n]:${NC}"
  read ADD_FILES
  ADD_FILES=${ADD_FILES:-Y}
  if [[ "$ADD_FILES" =~ ^[Yy]$ ]]; then
    git add .
    echo -e "${GREEN}Added all files to staging.${NC}"
  fi
fi

if git status --porcelain | grep -q '^[MARCD]'; then
  echo -e "${YELLOW}There are changes to be committed. Adding a commit message:${NC}"
  echo -e "${YELLOW}Enter commit message [Updated repository]:${NC}"
  read COMMIT_MSG
  COMMIT_MSG=${COMMIT_MSG:-"Updated repository"}
  git commit -m "$COMMIT_MSG"
  echo -e "${GREEN}Changes committed successfully.${NC}"
fi

# Check if git is already configured with the remote
REMOTE_URL=$(git remote get-url origin 2>/dev/null)
if [ $? -eq 0 ]; then
  echo -e "${YELLOW}Remote 'origin' is already configured to: $REMOTE_URL${NC}"
  echo -e "${YELLOW}Do you want to update it? [y/N]:${NC}"
  read UPDATE_REMOTE
  if [[ "$UPDATE_REMOTE" =~ ^[Yy]$ ]]; then
    git remote remove origin
  else
    echo -e "${GREEN}Keeping existing remote configuration.${NC}"
    REMOTE_CONFIGURED=true
  fi
fi

# Set up the remote repository URL if needed
if [ "$REMOTE_CONFIGURED" != "true" ]; then
  if [ "$PROTOCOL" = "ssh" ]; then
    REMOTE_URL="git@github.com:$GITHUB_USERNAME/$REPO_NAME.git"
  else
    REMOTE_URL="https://github.com/$GITHUB_USERNAME/$REPO_NAME.git"
    # Ask for personal access token when using HTTPS
    echo -e "${YELLOW}Please enter your GitHub personal access token for HTTPS authentication:${NC}"
    read -s GITHUB_TOKEN
    echo
    if [ ! -z "$GITHUB_TOKEN" ]; then
      REMOTE_URL="https://$GITHUB_USERNAME:$GITHUB_TOKEN@github.com/$GITHUB_USERNAME/$REPO_NAME.git"
    fi
  fi

  echo -e "\n${GREEN}Setting up remote repository URL: $REMOTE_URL${NC}"
  git remote add origin "$REMOTE_URL"
fi

# Check if GitHub CLI is installed
if command -v gh &> /dev/null; then
  echo -e "\n${GREEN}GitHub CLI detected. Using it to create the repository...${NC}"
  
  # Check if already logged in
  gh auth status &> /dev/null
  if [ $? -ne 0 ]; then
    echo -e "${YELLOW}Please login to GitHub CLI:${NC}"
    gh auth login
  fi
  
  # Create the repository
  echo -e "\n${GREEN}Creating private GitHub repository: $REPO_NAME${NC}"
  gh repo create "$REPO_NAME" --private --description "$REPO_DESCRIPTION" --source=. --remote=origin
  
  if [ $? -ne 0 ]; then
    echo -e "${RED}Failed to create repository with GitHub CLI.${NC}"
    echo -e "${YELLOW}Please create a repository manually on GitHub and then run:${NC}"
    echo -e "git push -u origin main"
    exit 1
  fi
else
  echo -e "\n${YELLOW}GitHub CLI not found. You will need to create the repository manually:${NC}"
  echo -e "1. Go to ${BLUE}https://github.com/new${NC}"
  echo -e "2. Repository name: ${BLUE}$REPO_NAME${NC}"
  echo -e "3. Set visibility to ${BLUE}Private${NC}"
  echo -e "4. DO NOT initialize with README, .gitignore, or license"
  echo -e "5. Click 'Create repository'"
  echo -e "\n${YELLOW}After creating the repository, would you like to try pushing now? [Y/n]:${NC}"
  read PUSH_NOW
  PUSH_NOW=${PUSH_NOW:-Y}
fi

# Push the repository
if [[ "$PUSH_NOW" =~ ^[Yy]$ ]] || [ "$PUSH_NOW" = "" ]; then
  echo -e "\n${GREEN}Pushing to GitHub...${NC}"
  git push -u origin main
  
  if [ $? -eq 0 ]; then
    echo -e "\n${GREEN}Success! Your repository has been pushed to GitHub.${NC}"
    echo -e "${GREEN}Repository URL: https://github.com/$GITHUB_USERNAME/$REPO_NAME${NC}"
  else
    echo -e "\n${RED}Push failed. Attempting to fix common issues...${NC}"
    
    # Check if it's an authentication issue
    if git push -u origin main 2>&1 | grep -q "Authentication failed"; then
      echo -e "${YELLOW}Authentication failed. Please check your token or credentials.${NC}"
      echo -e "${YELLOW}Would you like to re-enter your token? [Y/n]:${NC}"
      read RETRY_TOKEN
      RETRY_TOKEN=${RETRY_TOKEN:-Y}
      
      if [[ "$RETRY_TOKEN" =~ ^[Yy]$ ]]; then
        echo -e "${YELLOW}Please enter your GitHub personal access token:${NC}"
        read -s NEW_TOKEN
        echo
        
        if [ ! -z "$NEW_TOKEN" ]; then
          # Update remote URL with new token
          NEW_REMOTE="https://$GITHUB_USERNAME:$NEW_TOKEN@github.com/$GITHUB_USERNAME/$REPO_NAME.git"
          git remote set-url origin "$NEW_REMOTE"
          echo -e "${GREEN}Updated token in remote URL.${NC}"
          echo -e "${YELLOW}Trying to push again...${NC}"
          git push -u origin main
          
          if [ $? -eq 0 ]; then
            echo -e "\n${GREEN}Success! Your repository has been pushed to GitHub.${NC}"
            echo -e "${GREEN}Repository URL: https://github.com/$GITHUB_USERNAME/$REPO_NAME${NC}"
            exit 0
          fi
        fi
      fi
    fi
    
    echo -e "\n${RED}Push still failed. Please check:${NC}"
    echo -e "${YELLOW}1. Personal access token (needs 'repo' scope):${NC}"
    echo -e "   ${BLUE}https://github.com/settings/tokens${NC}"
    echo -e "${YELLOW}2. Make sure the repository exists on GitHub${NC}"
    echo -e "${YELLOW}3. If using SSH, verify your SSH key is set up:${NC}"
    echo -e "   ${BLUE}https://docs.github.com/en/authentication/connecting-to-github-with-ssh${NC}"
  fi
else
  echo -e "\n${YELLOW}When you're ready to push, run:${NC}"
  echo -e "git push -u origin main"
fi

echo -e "\n${BLUE}============================================${NC}"
echo -e "${GREEN}Setup script completed!${NC}"
echo -e "${BLUE}============================================${NC}"