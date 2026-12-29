// Transfer 100 ms of mono speech at 16 kHz per message.
class Speech extends AudioWorkletProcessor{
  frame=new Int16Array(1600)
  index=0
  process(inputs){
    const samples=inputs[0][0]
    if(samples)for(const sample of samples){
      this.frame[this.index++]=32767*Math.max(-1,Math.min(1,sample))
      if(this.index===1600){
        this.port.postMessage(this.frame.buffer,[this.frame.buffer])
        this.frame=new Int16Array(1600)
        this.index=0
      }
    }
    return true
  }
}
registerProcessor('speech',Speech)
