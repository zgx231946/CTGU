// Detect CPU rasterizers before creating meshes and the antialiased canvas.
// Only inspect the renderer locally, without changing browser settings.
function softwareRendering(){
  const probe=document.createElement('canvas');
  probe.width=probe.height=1;
  const gl=probe.getContext('webgl2',{powerPreference:'high-performance'});
  if(!gl)return false;
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  const name=gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /Microsoft Basic Render Driver|SwiftShader|llvmpipe|softpipe|software rasterizer/i.test(name);
}

export const lite=softwareRendering();
