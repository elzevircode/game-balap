// Windows x64 launcher. The bundled client uses a stable loopback origin so
// browser profiles survive updates. No Node runtime or LAN listener required.
package main

import (
	"embed"
	"fmt"
	"io/fs"
	"mime"
	"net"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"time"
)

//go:embed all:www
var assets embed.FS

const address = "127.0.0.1:38541"
const url = "http://" + address + "/"

func fail(msg string) {
	if runtime.GOOS == "windows" {
		exec.Command("msg.exe", "*", msg).Run()
	} else {
		fmt.Fprintln(os.Stderr, msg)
	}
	os.Exit(1)
}

func main() {
	root, err := fs.Sub(assets, "www")
	if err != nil {
		fail("Aset permainan tidak ditemukan.")
	}
	listener, err := net.Listen("tcp4", address)
	if err != nil {
		fail("Tutup Apex Rush yang sudah berjalan atau kosongkan port 38541.")
	}
	defer listener.Close()
	for ext, kind := range map[string]string{".js": "text/javascript", ".webp": "image/webp", ".woff2": "font/woff2", ".css": "text/css", ".glb": "model/gltf-binary", ".ogg": "audio/ogg", ".flac": "audio/flac"} {
		mime.AddExtensionType(ext, kind)
	}
	static := http.FileServer(http.FS(root))
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Host != address || (r.Method != "GET" && r.Method != "HEAD") {
			http.NotFound(w, r)
			return
		}
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Frame-Options", "DENY")
		static.ServeHTTP(w, r)
	})
	server := &http.Server{Handler: handler, ReadHeaderTimeout: 5 * time.Second}
	if len(os.Args) == 2 && os.Args[1] == "--serve" {
		server.Serve(listener)
		return
	}
	go server.Serve(listener)
	defer server.Close()
	for _, parts := range [][2]string{
		{"ProgramFiles(x86)", `Microsoft\Edge\Application\msedge.exe`},
		{"ProgramFiles", `Microsoft\Edge\Application\msedge.exe`},
		{"ProgramFiles", `Google\Chrome\Application\chrome.exe`},
		{"LOCALAPPDATA", `Google\Chrome\Application\chrome.exe`},
	} {
		base := os.Getenv(parts[0])
		if base == "" {
			continue
		}
		browser := filepath.Join(base, parts[1])
		if _, err := os.Stat(browser); err != nil {
			continue
		}
		profile := filepath.Join(os.Getenv("LOCALAPPDATA"), "ApexRush", "Profile")
		cmd := exec.Command(browser, "--app="+url, "--user-data-dir="+profile, "--start-maximized", "--no-first-run", "--disable-background-mode", "--no-default-browser-check")
		if cmd.Run() == nil {
			return
		}
	}
	fail("Apex Rush membutuhkan Microsoft Edge atau Google Chrome terbaru.")
}
