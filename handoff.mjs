import fs from 'node:fs';
import {analyze,markdown} from './analyze.mjs';
try{process.stdout.write(markdown(analyze(JSON.parse(fs.readFileSync(process.argv[2],'utf8')))))}catch{console.error('Expected a reviewed event file.');process.exitCode=2}
