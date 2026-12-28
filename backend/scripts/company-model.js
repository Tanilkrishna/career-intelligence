// Install only the pinned, checksum-verified local text model assets.
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const repo = 'Xenova/all-MiniLM-L6-v2';
const revision = '751bff37182d3f1213fa05d7196b954e230abad9';
const files = {
  'config.json': '7135149f7cffa1a573466c6e4d8423ed73b62fd2332c575bf738a0d033f70df7',
  'tokenizer.json': 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0',
  'tokenizer_config.json': '9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3',
  'onnx/model_quantized.onnx': 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'
};
const digest = data => createHash('sha256').update(data).digest('hex');
async function install() {
  for (const [file, sha] of Object.entries(files)) {
    const dest = path.join(__dirname, '../scratch/models', repo, file);
    if (await fs.readFile(dest).then(d => digest(d) === sha, () => false)) continue;
    const response = await fetch('https://huggingface.co/' + repo + '/resolve/' + revision + '/' + file,
      { signal: AbortSignal.timeout(180000) });
    if (!response.ok) throw Error('Download failed for ' + file);
    const data = Buffer.from(await response.arrayBuffer());
    if (digest(data) !== sha) throw Error('Unexpected model checksum for ' + file);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, data);
  }
  console.log('Verified local MiniLM model');
}
install().catch(error => { console.error(error.message); process.exitCode = 1; });
