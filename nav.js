// The floating menu slips away while you scroll down and returns when you scroll up.
{
  const menu = document.getElementById('menu'); let last = scrollY;
  addEventListener('scroll', () => {
    const y = Math.max(0, scrollY), d = y - last; if (Math.abs(d) < 6) return; last = y;
    const game = document.querySelector('.bg-stage')?.getBoundingClientRect();          // never on top of the board game
    const overGame = game && game.top < 80 && game.bottom > 80;
    menu.classList.toggle('away', y > 80 && (d > 0 || overGame) && !menu.contains(document.activeElement?.matches?.(':focus-visible') ? document.activeElement : null));
  }, { passive: true });
  menu.addEventListener('focusin', () => menu.classList.remove('away'));
}
