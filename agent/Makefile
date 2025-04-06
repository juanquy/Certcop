.PHONY: all clean build-all build-linux build-windows

VERSION := 1.1.0
BUILD_DIR := ./build

all: build-all

build-all: build-linux build-windows

clean:
	rm -rf $(BUILD_DIR)

$(BUILD_DIR):
	mkdir -p $(BUILD_DIR)

build-linux: $(BUILD_DIR)
	GOOS=linux GOARCH=amd64 go build -ldflags="-X main.version=$(VERSION)" -o $(BUILD_DIR)/certcop-agent-linux-amd64 main.go dummy-ui.go uninstall.go

build-windows: $(BUILD_DIR)
	GOOS=windows GOARCH=amd64 go build -ldflags="-X main.version=$(VERSION)" -o $(BUILD_DIR)/certcop-agent-windows-amd64.exe main.go windows-ui.go uninstall.go