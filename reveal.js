// Only animate elements already in view. Unobserved content is always visible.
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
if (motion.matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    let order = 0;
    for (const {target, isIntersecting} of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(target);
      if (!motion.matches || target.matches(':focus-within')) continue;
      target.style.setProperty('--delay', Math.min(order++, 3) * 65 + 'ms');
      target.classList.add('arrive');
    }
  });
  document.querySelectorAll('section[id] h2, .statement, .capabilities > *, .projects-art, .project-choice, .contact-copy, #inquiry, .company, .news')
    .forEach(el => observer.observe(el));
  motion.addEventListener('change', () => {
    observer.disconnect();
    document.querySelectorAll('.arrive').forEach(el => el.classList.remove('arrive'));
  }, {once:true});
}
