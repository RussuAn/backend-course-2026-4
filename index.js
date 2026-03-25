const { Command } = require("commander");
const fs = require("fs");
const http = require("http");

const program = new Command();


program.configureOutput({
  outputError: (str, write) => {
    if (str.includes("required option") || str.includes("argument missing")) {
      write("Please, specify all required parameters (-i, -h, -p)\n");
    } else {
      write(str);
    }
  }
});

program
  .requiredOption("-i, --input <path>", "шлях до вхідного файлу")
  .requiredOption("-h, --host <host>", "адреса сервера")
  .requiredOption("-p, --port <port>", "порт сервера");

program.parse(process.argv);
const options = program.opts();

if (!fs.existsSync(options.input)) {
  console.error("Cannot find input file");
  process.exit(1);
}

const server = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/plain" });
  res.end("Server is running\n");
});

server.listen(parseInt(options.port), options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});