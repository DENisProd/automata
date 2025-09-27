# Auto-generated Makefile for 1 projects
.PHONY: build deploy clean all

# Build all projects
build:
	@echo "Building amazing-automata..."
	@$(MAKE) amazing-automata-build

# Deploy all projects
deploy:
	@echo "Deploying amazing-automata..."
	@$(MAKE) amazing-automata-deploy

# Clean all projects
clean:
	@echo "Cleaning amazing-automata..."
	@$(MAKE) amazing-automata-clean

# Build and deploy all
all: build deploy

# amazing-automata targets
amazing-automata-build:
	@cd "/Users/denis/Documents/Programming/Hackathon/amazing-automata" && \
	npm install && \
	npm run build && \
	npm start && \
	echo "amazing-automata built successfully"

amazing-automata-deploy:
	@cd "/Users/denis/Documents/Programming/Hackathon/amazing-automata" && \
	docker build -t <image-name> . && \
	docker run -d -p 8080:8080 <image-name> && \
	echo "amazing-automata deployed successfully"

amazing-automata-clean:
	@cd "/Users/denis/Documents/Programming/Hackathon/amazing-automata" && \
	rm -rf node_modules/ dist/ build/
