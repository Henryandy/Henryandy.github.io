const header=document.getElementById('siteHeader');const progress=document.getElementById('pageProgress');const navToggle=document.getElementById('navToggle');const siteNav=document.getElementById('siteNav');const backToTop=document.getElementById('backToTop');const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();
function onScroll(){const h=document.documentElement;const denom=Math.max(1,h.scrollHeight-h.clientHeight);const scrolled=h.scrollTop/denom*100;if(progress)progress.style.width=scrolled+'%';if(header)header.classList.toggle('scrolled',window.scrollY>40);if(backToTop)backToTop.classList.toggle('show',window.scrollY>600);document.querySelectorAll('section[id]').forEach(sec=>{const top=sec.offsetTop-120,bottom=top+sec.offsetHeight;const link=document.querySelector(`.site-nav a[href="#${sec.id}"]`);if(link)link.classList.toggle('active',window.scrollY>=top&&window.scrollY<bottom);});}
window.addEventListener('scroll',onScroll);onScroll();
navToggle?.addEventListener('click',()=>{const open=siteNav.classList.toggle('open');navToggle.setAttribute('aria-expanded',open);});document.querySelectorAll('.site-nav a').forEach(a=>a.addEventListener('click',()=>{siteNav.classList.remove('open');navToggle?.setAttribute('aria-expanded','false')}));backToTop?.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('visible');observer.unobserve(entry.target);}})},{threshold:.14});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));}else{document.querySelectorAll('.reveal').forEach(el=>el.classList.add('visible'));}
let counted=false;function runCounters(){if(counted)return;counted=true;document.querySelectorAll('[data-count]').forEach(el=>{const target=Number(el.dataset.count)||0;let current=0;const step=Math.max(1,Math.ceil(target/36));const tick=()=>{current+=step;if(current>=target){el.textContent=target+'+';return;}el.textContent=current;requestAnimationFrame(tick);};tick();});}const metrics=document.querySelector('.metrics');if(metrics&&'IntersectionObserver' in window){const counterObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(entry.isIntersecting)runCounters();});},{threshold:.6});counterObserver.observe(metrics);}else{runCounters();}
document.querySelectorAll('.filter').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.filter').forEach(b=>b.classList.remove('active'));btn.classList.add('active');const val=btn.dataset.filter;document.querySelectorAll('.project-card').forEach(card=>{card.classList.toggle('hide',val!=='all'&&card.dataset.category!==val);});}));
const form=document.getElementById('contactForm');form?.addEventListener('submit',e=>{const note=document.getElementById('formNote');const email=form.email?.value.trim()||'';if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){e.preventDefault();if(note){note.textContent='Please enter a valid email address before submitting.';note.style.color='#f8b400';}return;}if(note){note.textContent='Submitting your message...';note.style.color='#aab8cf';}});


// Premium profile tilt and refined count animation
(function(){
  const profile=document.querySelector('.profile-frame');
  if(profile && window.matchMedia('(pointer:fine)').matches){
    profile.addEventListener('mousemove', function(e){
      const r=this.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width-.5;
      const y=(e.clientY-r.top)/r.height-.5;
      this.style.transform=`perspective(900px) rotateY(${x*7}deg) rotateX(${-y*7}deg) translateY(-4px)`;
    });
    profile.addEventListener('mouseleave', function(){
      this.style.transform='';
    });
  }

  const metricNumbers=document.querySelectorAll('.metrics [data-count]');
  metricNumbers.forEach(el=>{
    el.setAttribute('aria-live','polite');
    el.dataset.suffix='+';
  });
})();
