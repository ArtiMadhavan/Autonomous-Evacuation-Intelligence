const assert=require('node:assert/strict');
const net=require('node:net');
const {selectHost,sdkMajor,isCompatible,available}=require('../../mobile/scripts/start-phone.cjs');
assert.equal(selectHost({'vEthernet':[{family:'IPv4',internal:false,address:'172.20.0.1'}],'Wi-Fi':[{family:'IPv4',internal:false,address:'192.168.1.6'}]}).address,'192.168.1.6');
assert.equal(selectHost({Loopback:[{family:'IPv4',internal:true,address:'127.0.0.1'}]}),undefined);
assert.equal(selectHost({'Wi-Fi':[{family:'IPv4',internal:false,address:'169.254.2.1'}]}),undefined);
assert.equal(sdkMajor('~58.0.22'),58);
assert.equal(isCompatible('58.0.22','~58.0.22'),true);
assert.equal(isCompatible('57.0.30','~58.0.22'),false);
assert.throws(()=>sdkMajor('latest'),/Cannot determine Expo SDK/);

async function checkAddressFamilyPortDetection() {
  const server=net.createServer();
  await new Promise((resolve,reject)=>{
    server.once('error',reject);
    server.listen({port:0,host:'::',exclusive:true},resolve);
  });
  const address=server.address();
  assert.ok(address&&typeof address==='object');
  try {
    assert.equal(await available(address.port),false);
  } finally {
    await new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve()));
  }
}

void checkAddressFamilyPortDetection().then(
  ()=>console.log('PASS: Wi-Fi selection, invalid address exclusion, Expo SDK detection and IPv6-aware port selection'),
  error=>{console.error(error);process.exitCode=1;},
);
