import React from 'react';

interface DrinkOrderItem {
  name: string;
  note: string;
}

interface DrinkOrderSection {
  id: string;
  label: string;
  meta: string;
  items: DrinkOrderItem[];
}

const DRINK_ORDER_SECTIONS: DrinkOrderSection[] = [
  {
    id: 'wine',
    label: 'WINE',
    meta: '~0–2g sugar · best flavor-to-sugar ratio',
    items: [
      {
        name: 'Skin-Contact / Orange Wine',
        note: 'Dry, aromatic stone fruit & citrus peel',
      },
      {
        name: 'Chilled Red (glou-glou)',
        note: 'Gamay / Beaujolais, Frappato, Cinsault, chilled Pinot Noir',
      },
      {
        name: 'Crisp Aromatic Whites',
        note: 'Sancerre / Sauv Blanc, Albariño, Vinho Verde, Grüner Veltliner',
      },
      {
        name: 'Dry Rosé or Brut Sparkling',
        note: 'Provence rosé; Brut / Extra Brut Champagne, Crémant, or Cava',
      },
    ],
  },
  {
    id: 'cocktails',
    label: 'COCKTAILS',
    meta: 'Low-sugar swaps anywhere',
    items: [
      {
        name: 'Skinny / Fresh Paloma',
        note: 'Blanco tequila, fresh grapefruit, lime, soda — no agave/syrup',
      },
      {
        name: 'Botanical Gin + Club Soda',
        note: 'Roku or Hendrick’s + grapefruit or lemon/cucumber (never tonic)',
      },
      {
        name: 'Ranch Water',
        note: 'Blanco tequila, fresh lime, Topo Chico — crisp, zero sugar',
      },
      {
        name: 'Dry Spritz',
        note: 'Lillet Blanc / Cocchi Americano & soda, or half-sweet Hugo (Brut + splash St-Germain)',
      },
      {
        name: 'Dry French 75 or Southside',
        note: 'Gin + citrus (+ Brut or mint), ask for light syrup / dry side',
      },
    ],
  },
  {
    id: 'beer',
    label: 'BEER',
    meta: 'Crisp & dry',
    items: [
      {
        name: 'Bone-Dry Lagers',
        note: 'Asahi Super Dry, Sol / Pacifico / Modelo w/ lime, Super Bock, Peroni, Sapporo',
      },
      {
        name: 'Dry Stout',
        note: 'Guinness — creamy & roasty, low-ABV, non-sweet',
      },
    ],
  },
];

export const DrinkOrderGuide: React.FC = () => {
  return (
    <details className="fg-drink-guide">
      <summary className="fg-drink-guide-summary">
        <span className="fg-drink-guide-title font-mono">
          WHAT TO ORDER
        </span>
        <span className="fg-drink-guide-sub font-editorial">
          Low-Sugar Pocket Guide
        </span>
      </summary>

      <div className="fg-drink-guide-body">
        <div className="fg-drink-guide-sections">
          {DRINK_ORDER_SECTIONS.map((section) => (
            <div key={section.id} className="fg-drink-guide-group">
              <div className="fg-drink-guide-group-head">
                <span className="archival-overline text-accent">{section.label}</span>
                <span className="fg-drink-guide-meta font-mono">{section.meta}</span>
              </div>
              <ul className="fg-drink-guide-list">
                {section.items.map((item) => (
                  <li key={item.name} className="fg-drink-guide-item">
                    <span className="fg-drink-guide-name">{item.name}</span>
                    <span className="fg-drink-guide-note">{item.note}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="fg-drink-guide-worth-it">
          <span className="font-mono fg-drink-guide-worth-label">WORTH THE SUGAR:</span>{' '}
          Craft house signatures with real tea, spice, or fresh fruit infusions (Earl Grey, cardamom/rose, lychee, passionfruit, guava). Skip well-bar mules, pre-mixed spicy margs, and syrupy liqueurs.
        </p>
      </div>
    </details>
  );
};
