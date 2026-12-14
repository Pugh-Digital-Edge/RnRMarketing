import { strokeIcon } from '../../scripts/stroke-icon';

const header = document.querySelector('#cs-navigation');
if (header) {
    const button = header.querySelector('.cs-toggle');
    const desktop = window.matchMedia('(min-width: 68rem)');
    const icon = button.querySelector('path[data-close]');
    const menuPath = icon.getAttribute('d');
    let setIcon = desktop.matches ? null : strokeIcon(icon);
    const menus = header.querySelectorAll('nav details');
    const setMenu = (open) => {
        button.setAttribute('aria-expanded', String(open));
        button.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        setIcon?.(open ? icon.dataset.close : menuPath);
        if (!open) menus.forEach((menu) => { menu.open = false; });
    };
    button.addEventListener('click', () => setMenu(button.getAttribute('aria-expanded') !== 'true'));
    // Tapping a control in WebKit can leave focus on the document body.
    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return;
        const open = header.querySelector('nav details[open]');
        if (open) {
            open.open = false;
            open.querySelector('summary').focus();
        } else if (button.getAttribute('aria-expanded') === 'true') {
            setMenu(false);
            button.focus();
        }
    });
    document.addEventListener('click', (event) => {
        if (!header.contains(event.target) || event.target.closest('a, [data-custom-chat]')) setMenu(false);
    });
    header.addEventListener('focusout', (event) => {
        if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
    });
    menus.forEach((menu) => {
        const summary = menu.querySelector('summary');
        const links = [...menu.querySelectorAll('a')];
        menu.addEventListener('focusout', (event) => {
            if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
        });
        // Link tabbing depends on the visitor's system keyboard preferences.
        menu.addEventListener('keydown', (event) => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            if (!menu.open && !event.key.startsWith('Arrow')) return;
            event.preventDefault();
            menu.open = true;
            const at = links.indexOf(event.target);
            if (event.key === 'Home') links[0].focus();
            else if (event.key === 'End') links.at(-1).focus();
            else if (event.key === 'ArrowDown') (links[at + 1] || summary).focus();
            else (at === -1 ? links.at(-1) : links[at - 1] || summary).focus();
        });
    });
    desktop.addEventListener('change', () => {
        if (!desktop.matches) setIcon ??= strokeIcon(icon);
        setMenu(false);
    });
}
