export function memory(){
  const records=new Map()
  return {
    async get(key){return structuredClone(records.get(key)?.data)},
    async getWithMetadata(key){return structuredClone(records.get(key))},
    async setJSON(key,value,opts){
      const old=records.get(key)
      if(opts.onlyIfNew?!!old:opts.onlyIfMatch!==old?.etag)return {modified:false}
      records.set(key,{etag:(old?.etag||0)+1,data:structuredClone(value)})
      return {modified:true}
    }
  }
}
