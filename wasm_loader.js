// Reassemble official engine bytes from small static assets, preserving the
// streaming response used by Godot. No game logic or engine bytes are changed.
(() => {
  const fetchOriginal = window.fetch.bind(window);
  const parts = ["index.wasm.part0", "index.wasm.part1", "index.wasm.part2", "index.wasm.part3", "index.wasm.part4"];
  const byteLength = 39514754;
  window.fetch = async (resource, options) => {
    const requestUrl = new URL(resource instanceof Request ? resource.url : resource, location.href);
    if (requestUrl.origin !== location.origin || !requestUrl.pathname.endsWith('/index.wasm')) {
      return fetchOriginal(resource, options);
    }
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for (const part of parts) {
            const response = await fetchOriginal(new URL(part, requestUrl), options);
            if (!response.ok) throw new Error('Engine download failed: ' + response.status);
            const reader = response.body.getReader();
            for (;;) {
              const {done, value} = await reader.read();
              if (done) break;
              controller.enqueue(value);
            }
          }
          controller.close();
        } catch (error) { controller.error(error); }
      }
    });
    return new Response(stream, {headers:{'Content-Type':'application/wasm','Content-Length':String(byteLength)}});
  };
})();
