'use client';

import { motion } from 'motion/react';

// Fades and slides its children in. By default when they first scroll into view;
// with `onLoad`, straight away (for the top of the page). `index` staggers siblings by 60ms each.
// onLoad uses a CSS animation (.reveal-load in globals.css), so the top of the page shows from the first paint
// instead of waiting for JavaScript. Scroll reveals are marked data-reveal so a <noscript> style can show them.
export default function Reveal({ as = 'div', index = 0, onLoad = false, children, style, ...props }) {
    if (onLoad) {
        const Tag = as;
        return (
            <Tag {...props} className={`reveal-load ${props.className ?? ''}`} style={{ '--i': index, ...style }}>
                {children}
            </Tag>
        );
    }
    const Tag = motion[as];
    return (
        <Tag
            data-reveal
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -10% 0px' }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: index * 0.06 }}
            style={style}
            {...props}
        >
            {children}
        </Tag>
    );
}
