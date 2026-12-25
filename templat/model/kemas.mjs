// Memeriksa lalu memadatkan model dari Blender untuk web. Geometri dipadatkan meshopt tanpa mengubah angkanya.
//   node model/kemas.mjs <id>                          model/sumber/{benda,kendaraan}/<id>.glb -> public/{benda,kendaraan}/<id>.glb
//   node model/kemas.mjs <id> <asal.glb> <hasil.glb>   berkas lain, misalnya tokoh bertulang
import { existsSync, mkdirSync, statSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune, reorder } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const P = fileURLToPath(new URL('..', import.meta.url)), jenis = existsSync(`${P}model/benda/${process.argv[2]}.py`) ? 'benda' : 'kendaraan', [id, asal = `${P}model/sumber/${jenis}/${id}.glb`, ke = `${P}public/${jenis}/${id}.glb`] = process.argv.slice(2), panggangan = !process.argv[3];
if (!id) { console.log('node model/kemas.mjs <id> [asal.glb hasil.glb]'); process.exit(1); }
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), d = await io.read(asal);
const segi = n => n.getMesh().listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0), simpul = d.getRoot().listNodes().filter(n => n.getMesh()); let tampil = 0;
for (const n of simpul) { const g = n.getName(), pilihan = /^(bemper|kit|atap|knalpot|velg)[1-9]/.test(g); if (!pilihan) tampil += segi(n) * (/^(roda|velg)/.test(g) ? 2 : 1); console.log(`  ${g.padEnd(12)} ${segi(n)} segitiga`); }
if (!panggangan || jenis === 'benda') console.log(`${tampil} segitiga (benda: batas 6000)`); else { const kurang = ['bodi', 'roda-d', 'roda-b'].filter(g => !simpul.some(n => n.getName() === g)); if (kurang.length) { console.log('BELUM LENGKAP, tidak ada: ' + kurang.join(' ')); process.exit(1); } console.log(`rakitan bawaan ${tampil} segitiga (batas 22000)`); }
// Tulang tokoh tidak boleh diurutkan ulang, jadi reorder hanya untuk hasil panggangan
await d.transform(prune({ keepAttributes: true, keepLeaves: true }), ...(panggangan ? [reorder({ encoder: MeshoptEncoder })] : []));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
mkdirSync(dirname(ke), { recursive: true }); await io.write(ke, d); console.log(`${ke.replaceAll('\\', '/')}  ${(statSync(ke).size / 1e6).toFixed(2)} MB (batas ${jenis === 'benda' ? '1' : '2,5'} MB)`);
