// Mirror the responsive English portrait without resizing the photo to translated copy.
(() => {
 const bio = document.querySelector('.about-bio');
 const frame = document.querySelector('.about-portrait-frame');
 const desktop = matchMedia('(min-width:721px)');
 const sample = document.createElement('div');
 sample.className = 'about-bio english-measure';
 sample.lang = 'en';
 sample.translate = false;
 sample.setAttribute('aria-hidden','true');
 ['About', ...["I’m a creative director and brand designer based in Belgium, with over a decade of experience in graphic design. I study a brand’s audience and competitors to shape its positioning, key messages and tone of voice. I guide each project from the first concept to the final design.","My background in graphic design and scientific illustration shapes how I draw and work with detail. I create visual identities, logo systems, typography, colour palettes and brand guidelines, with applications in packaging, signage and digital design. I also direct fashion campaigns, lookbooks and AI-assisted product imagery.","I help teams decide what should evolve as their brand grows and what people should still recognise in the way it looks, speaks and behaves. If you’re developing a new brand or planning a campaign, tell me about your project."]].forEach((text,i) => {
   const node = document.createElement(i ? 'p' : 'h1');
   node.textContent = text;
   sample.append(node);
 });
 function measure() {
   if (!desktop.matches) return;
   const grid = bio.parentElement.getBoundingClientRect();
   const column = bio.getBoundingClientRect();
   const rtl = document.documentElement.dir === 'rtl';
   sample.style.width = (rtl ? column.right - grid.left : grid.right - column.left) + 'px';
   bio.after(sample);
   const height = sample.getBoundingClientRect().height;
   sample.remove();
   frame.style.setProperty('--portrait-height', height + 'px');
 }
 measure();
 new ResizeObserver(measure).observe(bio);
 window.addEventListener('resize',measure);
 document.fonts.ready.then(measure);
})();

