const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const {install}=require('./pad.cjs')
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage']})
  try{
    const page=await b.newPage({viewport:{width:1250,height:980}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.evaluate(install)
    await page.setContent(fs.readFileSync('docs/Guide.html','utf8'))
    await page.waitForSelector('.row')
    await page.keyboard.down('j')
    await page.waitForSelector('.row.active',{timeout:3000})
    assert.equal(await page.locator('.active dt').textContent(),'挥剑')
    await page.keyboard.up('j')
    for(let j=0;j<4;j++){
      await page.locator('button').nth(j).click()
      assert.equal(await page.locator('.row').count(),21)
      if(j>0){
        await page.evaluate(()=>sensor.set(1<<5))
        await page.waitForSelector('.row.active',{timeout:3000})
        assert((await page.locator('.row.active dt').allTextContents()).includes('格返'))
        await page.evaluate(()=>{sensor.set(0);sensor.pad.axes[3]=-.95})
        await page.waitForFunction(()=>document.querySelector('.row.active dt')?.textContent==='剑式')
        await page.evaluate(()=>{sensor.pad.axes[2]=.94;sensor.pad.axes[3]=0})
        await page.waitForFunction(()=>document.querySelector('.row.active dt')?.textContent==='切换装备')
        await page.evaluate(()=>{sensor.pad.axes[2]=0})
      }
      if(j===1)await page.screenshot({fullPage:true,path:'test-results/card.jpg',quality:90})
    }
    for(const width of [1440,1024,830,690,390,320]){
      await page.setViewportSize({width,height:844})
      const w=await page.evaluate(()=>document.documentElement.scrollWidth)
      assert(w<=width,[width,w].join(' vs '))
    }
    assert(!errors.length)
    console.log('PASS manual. 4 layouts, keyboard and controller highlight, six screen widths')
  }catch(e){console.error(e);process.exitCode=1}
  finally{await b.close()}
})()

