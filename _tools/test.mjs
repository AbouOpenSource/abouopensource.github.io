import { mkdtemp, mkdir, readFile, writeFile, rm, stat, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { publish } from './publication.mjs'
import { decryptCourse } from '../assets/js/dechiffrer.js'

export async function testPublication(){
  const root=await mkdtemp(join(tmpdir(),'course-test-'))
  try {
    const site=join(root,'site')
    const dir=join(site,'courses/reserves')
    const source=join(root,'cours-prives')
    const catalogue=join(dir,'catalogue.json')
    await mkdir(dir,{recursive:true})
    await mkdir(source)
    await writeFile(catalogue,'[]')
    const lesson='<html lang="fr"><p>Exercice privé sur les taux</p></html>'
    await writeFile(join(source,'test.html'),lesson)
    const keyFile=await publish(site,'test','Initiation')
    const key=(await readFile(keyFile,'utf8')).trim()
    const data=await readFile(join(dir,'test.bin'))
    assert.equal((await stat(keyFile)).mode & 0o777,0o600)
    assert.deepEqual(JSON.parse(await readFile(catalogue)),[{id:'test',title:'Initiation'}])
    assert(!data.includes('Exercice privé'))
    assert(!data.includes(key))
    assert.equal(await decryptCourse('test',key,data),lesson)
    await assert.rejects(decryptCourse('test','A'.repeat(43),data))
    await assert.rejects(decryptCourse('other',key,data))
    await assert.rejects(decryptCourse('test','',data))
    const tampered=Buffer.from(data)
    tampered[12]^=1
    await assert.rejects(decryptCourse('test',key,tampered))
    await assert.rejects(publish(site,'../test','Titre'))
    await writeFile(join(source,'test.html'),lesson+'\n')
    await publish(site,'test','Autre titre')
    const updated=await readFile(join(dir,'test.bin'))
    assert(!updated.subarray(0,12).equals(data.subarray(0,12)))
    assert.equal(await decryptCourse('test',key,updated),lesson+'\n')
    assert.deepEqual(JSON.parse(await readFile(catalogue)),[{id:'test',title:'Autre titre'}])
    await unlink(keyFile)
    await assert.rejects(publish(site,'test','Perte de clé'))
  } finally {
    await rm(root,{recursive:true,force:true})
  }
}
await testPublication()
