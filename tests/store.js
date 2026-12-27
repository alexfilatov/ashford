export function memory(){
  let data,etag=0
  return {
    async get(){return structuredClone(data)},
    async getWithMetadata(){return data?{data:structuredClone(data),etag}:null},
    async setJSON(key,value,opts){
      if(opts.onlyIfNew?!!data:opts.onlyIfMatch!==etag)return {modified:false}
      etag++
      data=structuredClone(value)
      return {modified:true}
    }
  }
}
