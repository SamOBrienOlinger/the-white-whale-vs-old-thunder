import {test,expect} from '@playwright/test';
test('campaign is discoverable, supports keyboard and reveals all three targets',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('/');await page.getByRole('link',{name:'Explore the three-day campaign'}).click();
  await page.selectOption('#level','legendary');await page.locator('#start button').click();
  await expect(page.locator('#chart button')).toHaveCount(81);
  await page.locator('#chart button').first().focus();await page.keyboard.press('ArrowRight');
  await expect(page.locator('#chart button').nth(1)).toBeFocused();
  for(let day=0;day<3;day++){
    await page.locator('#ability').click();await expect(page.locator('#ability')).toBeDisabled();
    for(let i=0;i<5;i++){if(await page.locator('#result').isVisible())break;await page.locator('#chart button:enabled').first().click();}
    await expect(page.locator('#result')).toBeVisible();await expect(page.locator('#chart [data-target]')).toHaveCount(5);
    await page.locator('#next').click();
  }
  await expect(page.locator('#result-copy')).toContainText('of 3 days won');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.locator('#restart').click();await expect(page.locator('#records')).toContainText('legendary');expect(errors).toEqual([]);
});
test('both roles and all four difficulties render appropriate chart and counters',async({page})=>{
  await page.goto('/campaign.html');
  for(const [role,level,count,attempts,hits] of [['moby','novice',49,7,2],['ahab','classic',49,5,2],['moby','expert',49,4,3],['ahab','legendary',81,4,3]]){
    await page.selectOption('#side',role);await page.selectOption('#level',level);await page.locator('#start button').click();
    await expect(page.locator('#chart button')).toHaveCount(count);await expect(page.locator('#stats')).toHaveText('0/'+hits+' strikes · '+attempts+' chances left');
    await page.locator('#ability').click();await expect(page.locator('#ability-note')).toContainText(role==='moby'?'Echo-location':'Lookout');await page.locator('#restart').click();
  }
});
