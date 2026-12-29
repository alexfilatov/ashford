// Illustrative pilot amounts in whole pounds. Keep any division remainder
// with the owner, so every unit pays the same and the totals always balance.
export function repairShares(cost,units,withGrant){
  const grant=withGrant?Math.min(10000,Math.floor(cost/2)):0
  const each=Math.floor((cost-grant)/(3*units))
  return {grant,each,owner:cost-grant-each*units}
}

export function restorationExample(node,section){
  node('h2','What would each business pay?')
  node('p','Try a repair estimate for one building. In this example the owner pays two thirds of the balance and the shops share the rest equally. Count empty units too. The owner covers their shares.')
  const box=node('div','',section,'repair-estimate')
  function field(title,value,max){
    const input=node('input','',node('label',title,box))
    Object.assign(input,{type:'number',required:true,min:1,max,step:1,value})
    input.oninput=update
    return input
  }
  const cost=field('Repair quote (£)',18000,100000000)
  const units=field('Shop units',3,1000)
  const label=node('label','',box,'grant-option')
  const grant=node('input','',label)
  grant.type='checkbox'
  grant.checked=true
  grant.onchange=update
  label.append('Include proposed 50% grant, capped at £10,000')
  const result=node('output','',box)
  const money=new Intl.NumberFormat('en-GB',{style:'currency',currency:'GBP',maximumFractionDigits:0})
  function update(){
    result.replaceChildren()
    if(!cost.validity.valid||!units.validity.valid){
      result.textContent='Enter a positive whole number in both fields, up to £100 million and 1,000 units.'
      return
    }
    const shares=repairShares(cost.valueAsNumber,units.valueAsNumber,grant.checked)
    for(const [title,amount] of [['Council grant',shares.grant],['Owner’s base share',shares.owner],['Each shop’s share',shares.each]]){
      const line=node('span',title,result)
      node('b',money.format(amount),line)
    }
  }
  update()
  node('small','Illustrative figures only. No grant or business contribution has been agreed.',box)
}
