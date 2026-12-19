# AdSense top-unit sizing guidance

**Checked:** 2026-12-19  
**Scope:** AdSense recommendations for the site's top responsive display unit and the applied implementation.

## Findings and recommendation

- **Responsive is Google's default and recommendation for responsive sites.** It adapts ad size to the available layout/device and supports orientation changes. Google cautions against placing responsive ads in fixed/limited-height containers because creatives may be taller on some devices/browsers. If height must be limited, Google directs publishers to modify responsive code with CSS media queries. ([About the responsive behavior of display ad units](https://support.google.com/adsense/answer/9183362?hl=en); [Create a display ad unit](https://support.google.com/adsense/answer/9274025?hl=en))
- **`data-ad-format="horizontal"` is supported.** Google describes horizontal as a general shape setting for responsive ads on desktop; it is not a promise of one exact width/height. The shape option and mobile full-width behavior are separate. Google recommends `data-full-width-responsive="true"`; it expands to full mobile-screen width more often and may improve potential earnings. ([How to use responsive ad tag parameters](https://support.google.com/adsense/answer/9183460?hl=en))
- **A 90px height can be used, but only with intentional responsive sizing.** Google's approved responsive-code examples include an expandable-width/fixed-height option and exact per-screen-width sizes. Google calls these advanced modifications and recommends them only when comfortable editing the code; test across screen sizes. A 760px breakpoint is not a Google-prescribed breakpoint: Google's examples use 500px and 800px as illustrations, not universal thresholds. ([How to modify your responsive ad code](https://support.google.com/adsense/answer/9183363?hl=en))
- **Fixed-size units are a different choice.** Google recommends responsive units for responsive layouts; fixed-size units do not adapt to screen/orientation changes and can have less available inventory. Fixed-sized display inventory must also meet Google's size limits (width/height minimums and maximums). A 728×90 leaderboard is listed as a top-performing size, but that does not make every responsive horizontal unit a fixed 728×90 ad. ([Guidelines for fixed-sized display ad units](https://support.google.com/adsense/answer/9185043?hl=en); [Guide to ad sizes](https://support.google.com/adsense/answer/6002621?hl=en))
- **Do not crop ad creatives to fit a slot.** Google's guidance warns against code that covers ads/content or causes overlap, and against presentation changes that harm advertiser conversions. It does not explicitly name `overflow:hidden` or “cropping”; avoiding clipping is a conservative application of those rules and the responsive-height warning. Use supported sizing rules so the entire creative remains visible rather than masking overflow. ([Modifications of AdSense ad code](https://support.google.com/adsense/answer/1354736?hl=en); [Ad placement policies](https://support.google.com/adsense/answer/1346295?hl=en))
- **Hide only confirmed unfilled ads to remove empty whitespace.** Google documents targeting `ins.adsbygoogle[data-ad-status="unfilled"]` with `display:none !important`. It cautions not to initially hide units before the ad request; this rule activates only after the status is added. ([Use the data-ad-status parameter to hide unfilled ad units](https://support.google.com/adsense/answer/10762946?hl=en))

## Repository-specific assessment

The requested layout uses Google's approved advanced responsive-code technique: the ad can expand to available width, is 90px tall on tablet and desktop widths (above 500px), and uses a separate 100px mobile size at 500px and below. The `<ins>` uses a unique CSS class with an underscore and omits the standard `data-ad-format` and `data-full-width-responsive` parameters as in Google's CSS-defined sizing examples. This is an intentional exception to Google's recommended default of unconstrained responsive sizing; actual filled creatives must be checked at target widths, and the slot must not clip or overlap content. The 500px breakpoint is a site choice based on the range in Google's example, not a universal device rule.

## Source list

All sources are first-party Google AdSense Help pages:

1. [About the responsive behavior of display ad units](https://support.google.com/adsense/answer/9183362?hl=en)
2. [How to use responsive ad tag parameters](https://support.google.com/adsense/answer/9183460?hl=en)
3. [How to modify your responsive ad code](https://support.google.com/adsense/answer/9183363?hl=en)
4. [Guidelines for fixed-sized display ad units](https://support.google.com/adsense/answer/9185043?hl=en)
5. [Create a display ad unit](https://support.google.com/adsense/answer/9274025?hl=en)
6. [Guide to ad sizes](https://support.google.com/adsense/answer/6002621?hl=en)
7. [Modifications of AdSense ad code](https://support.google.com/adsense/answer/1354736?hl=en)
8. [Ad placement policies](https://support.google.com/adsense/answer/1346295?hl=en)
9. [Use the data-ad-status parameter to hide unfilled ad units](https://support.google.com/adsense/answer/10762946?hl=en)
