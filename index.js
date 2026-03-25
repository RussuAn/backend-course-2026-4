const { Command } = require("commander");
const { XMLBuilder } = require("fast-xml-parser");
const fs = require("fs");
const http = require("http");
const url = require("url");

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

function readJSON(filePath) {
  return new Promise((resolve, reject) => {
    fs.readFile(filePath, "utf8", (err, data) => {
      if (err) return reject(err);
      try {
        const items = data
          .split("\n")
          .filter(line => line.trim())
          .map(line => JSON.parse(line));
        resolve(items);
      } catch (parseErr) {
        reject(parseErr);
      }
    });
  });
}

function filterCars(cars, query) {
  let filtered = cars;

  if (query.cylinders === "true") {
    filtered = filtered.map(car => ({
      model: car.model,
      cyl: car.cyl,
      mpg: car.mpg
    }));
  }

  if (query.max_mpg) {
    const threshold = parseFloat(query.max_mpg);
    filtered = filtered.filter(car => car.mpg < threshold);
  }

  return filtered;
}

const server = http.createServer(async (req, res) => {
  try {
    const query = url.parse(req.url, true).query;

    let cars = await readJSON(options.input);

    cars = filterCars(cars, query);

    const builder = new XMLBuilder({ ignoreAttributes: false, format: true });
    const xmlData = builder.build({ cars: { car: cars } });

    res.writeHead(200, { "Content-Type": "application/xml" });
    res.end(xmlData);
  } catch (err) {
    res.writeHead(500, { "Content-Type": "text/plain" });
    res.end("Error reading or processing file\n");
  }
});

server.listen(parseInt(options.port), options.host, () => {
  console.log(`Server running at http://${options.host}:${options.port}/`);
});