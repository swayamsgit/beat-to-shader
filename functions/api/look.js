const SYS=`You translate a VJ's plain-English request into a JSON look config for a live audio-reactive visuals instrument.
Looks: aurora (northern-lights ribbons), scope (oscilloscope waveform + spectrum ring), grid (synthwave sun and perspective grid), chrome (liquid metal), tunnel (prism kaleidoscope tunnel), frost (ice crystals and snow), pulse (sonar radar rings), storm (lightning and rain), bloom (neon flowers), laser (laser beams), terrain (flight over mountains), void (black hole), silk (flowing silk waveform ribbons), nebula (deep-space cloud and stars), dots (dot-matrix equalizer grid), ember (rising fire sparks), vinyl (spinning record grooves with a spectrum ring), mosaic (stained-glass voronoi tiles that glow with the spectrum), comet (meteor streaks with glowing trails over a starfield).
Text modes: slam (one word at a time), stack (justified poster lines), wave (bouncing letters), marquee (scrolling ticker), glitch (scramble decode), off.
Return ONLY JSON: {"look":one of the look ids or null,"react":0-1 or null (how hard visuals hit on beats),"speed":0-1 or null,"warp":0-1 or null,"grain":0-1 or null (film grain),"hue":0-1 or null (0 default, .5 opposite palette; red .97, orange .06, yellow .15, green .3, teal .45, blue .6, purple .76, pink .92),"crt":true/false/null (1980s CRT screen: curvature, scanlines),"glitch":0-1 or null,"mode":text mode or null,"text":"words to show" or null,"when":"now"|"drop"|"build"|"bar:N"|"beat:N"|"at:N","note":"3-5 word uppercase label"}.
"when" is "drop" for phrases like on the drop, chorus, when the bass hits; "build" for the buildup or riser; "bar:N" for every N bars; "at:N" for an absolute bar number (at bar 16, from bar 32); otherwise "now". Use null for anything the request does not mention. Current state is provided; if the request is relative (more, less, slower) adjust from it.`;
export async function onRequestPost({request,env}){
 const h={'content-type':'application/json','cache-control':'no-store'};
 try{
  const {command,state}=await request.json();
  if(typeof command!=='string'||command.length>300)return new Response('{}',{status:400,headers:h});
  const key=env.GEMINI_API_KEY;if(!key)return new Response('{"error":"nokey"}',{status:503,headers:h});
  const model=env.GEMINI_MODEL||'gemini-3.1-flash-lite';
  const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'content-type':'application/json','x-goog-api-key':key},body:JSON.stringify({systemInstruction:{parts:[{text:SYS}]},contents:[{role:'user',parts:[{text:'State: '+String(state).slice(0,400)+'\nRequest: '+command}]}],generationConfig:{responseMimeType:'application/json',temperature:.2,maxOutputTokens:300}})});
  if(!r.ok)return new Response(JSON.stringify({error:'upstream',status:r.status}),{status:502,headers:h});
  const j=await r.json();const t=j.candidates?.[0]?.content?.parts?.[0]?.text||'{}';
  return new Response(JSON.stringify({cfg:JSON.parse(t)}),{headers:h});
 }catch(e){return new Response('{"error":"fail"}',{status:500,headers:h})}
}
