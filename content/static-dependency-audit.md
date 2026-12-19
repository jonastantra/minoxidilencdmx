# Auditoria de dependencias estaticas

Fecha: 2026-12-19T15:18:53.790Z

## Resultado

Estado: revisar antes de publicar.

## Conteo

- Archivos en dist: 1362
- HTML revisados: 96
- Referencias WordPress: 0
- Assets locales faltantes: 0
- Rutas internas faltantes: 0
- URLs protocol-relative: 0

## Hosts externos permitidos

Estos no son dependencias de WordPress. Son salidas funcionales o embeds que se mantienen a proposito:

- api.whatsapp.com: 751
- www.googletagmanager.com: 192
- www.facebook.com: 96
- maximus-inc.com.mx: 96
- wa.me: 96
- medlineplus.gov: 11
- dailymed.nlm.nih.gov: 9
- www.aad.org: 6
- www.fda.gov: 2
- www.gob.mx: 2
- www.tiktok.com: 2
- www.google.com: 1

## Muestras si hay problemas

```json
{
  "wordpressRefs": [],
  "localAssetMissing": [],
  "internalMissing": [],
  "unexpectedExternalHosts": [
    {
      "host": "www.googletagmanager.com",
      "count": 192,
      "samples": [
        {
          "file": "/404.html",
          "ref": "https://www.googletagmanager.com/gtm.js?id="
        },
        {
          "file": "/404.html",
          "ref": "https://www.googletagmanager.com/ns.html?id=GTM-5HCGBGWL"
        },
        {
          "file": "/blog/index.html",
          "ref": "https://www.googletagmanager.com/gtm.js?id="
        },
        {
          "file": "/blog/index.html",
          "ref": "https://www.googletagmanager.com/ns.html?id=GTM-5HCGBGWL"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/aceite/index.html",
          "ref": "https://www.googletagmanager.com/gtm.js?id="
        }
      ]
    },
    {
      "host": "www.facebook.com",
      "count": 96,
      "samples": [
        {
          "file": "/404.html",
          "ref": "https://www.facebook.com/tr?id=1103563572544229&ev=PageView&noscript=1"
        },
        {
          "file": "/blog/index.html",
          "ref": "https://www.facebook.com/tr?id=1103563572544229&ev=PageView&noscript=1"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/aceite/index.html",
          "ref": "https://www.facebook.com/tr?id=1103563572544229&ev=PageView&noscript=1"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/balsamos/index.html",
          "ref": "https://www.facebook.com/tr?id=1103563572544229&ev=PageView&noscript=1"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/ceras-para-barba-y-bigote/index.html",
          "ref": "https://www.facebook.com/tr?id=1103563572544229&ev=PageView&noscript=1"
        }
      ]
    },
    {
      "host": "maximus-inc.com.mx",
      "count": 96,
      "samples": [
        {
          "file": "/404.html",
          "ref": "https://maximus-inc.com.mx/products/1-balsamo-de-minoxidil-al-20-4-oz-crecimiento-de-barba-y-bigote-extra-fuerte-cierra-huecos?variant=47619198222498&utm_source=minoxidilencdmx&utm_medium=banner_top&utm_campaign=temporada_2026"
        },
        {
          "file": "/blog/index.html",
          "ref": "https://maximus-inc.com.mx/products/1-balsamo-de-minoxidil-al-20-4-oz-crecimiento-de-barba-y-bigote-extra-fuerte-cierra-huecos?variant=47619198222498&utm_source=minoxidilencdmx&utm_medium=banner_top&utm_campaign=temporada_2026"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/aceite/index.html",
          "ref": "https://maximus-inc.com.mx/products/1-balsamo-de-minoxidil-al-20-4-oz-crecimiento-de-barba-y-bigote-extra-fuerte-cierra-huecos?variant=47619198222498&utm_source=minoxidilencdmx&utm_medium=banner_top&utm_campaign=temporada_2026"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/balsamos/index.html",
          "ref": "https://maximus-inc.com.mx/products/1-balsamo-de-minoxidil-al-20-4-oz-crecimiento-de-barba-y-bigote-extra-fuerte-cierra-huecos?variant=47619198222498&utm_source=minoxidilencdmx&utm_medium=banner_top&utm_campaign=temporada_2026"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/ceras-para-barba-y-bigote/index.html",
          "ref": "https://maximus-inc.com.mx/products/1-balsamo-de-minoxidil-al-20-4-oz-crecimiento-de-barba-y-bigote-extra-fuerte-cierra-huecos?variant=47619198222498&utm_source=minoxidilencdmx&utm_medium=banner_top&utm_campaign=temporada_2026"
        }
      ]
    },
    {
      "host": "wa.me",
      "count": 96,
      "samples": [
        {
          "file": "/404.html",
          "ref": "https://wa.me/525569380408?text=Hola%2C%20quiero%20informaci%C3%B3n%20del%20B%C3%A1lsamo%20Minoxidil%2020%25"
        },
        {
          "file": "/blog/index.html",
          "ref": "https://wa.me/525569380408?text=Hola%2C%20quiero%20informaci%C3%B3n%20del%20B%C3%A1lsamo%20Minoxidil%2020%25"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/aceite/index.html",
          "ref": "https://wa.me/525569380408?text=Hola%2C%20quiero%20informaci%C3%B3n%20del%20B%C3%A1lsamo%20Minoxidil%2020%25"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/balsamos/index.html",
          "ref": "https://wa.me/525569380408?text=Hola%2C%20quiero%20informaci%C3%B3n%20del%20B%C3%A1lsamo%20Minoxidil%2020%25"
        },
        {
          "file": "/categoria-producto/barba-y-bigote/ceras-para-barba-y-bigote/index.html",
          "ref": "https://wa.me/525569380408?text=Hola%2C%20quiero%20informaci%C3%B3n%20del%20B%C3%A1lsamo%20Minoxidil%2020%25"
        }
      ]
    },
    {
      "host": "www.tiktok.com",
      "count": 2,
      "samples": [
        {
          "file": "/guias/minoxidil-funciona-o-es-mentira/index.html",
          "ref": "https://www.tiktok.com/embed/v2/7431316592169946373"
        },
        {
          "file": "/guias/para-que-sirve-el-minoxidil/index.html",
          "ref": "https://www.tiktok.com/embed/v2/7431309126828936454"
        }
      ]
    }
  ],
  "protocolRelativeRefs": []
}
```
