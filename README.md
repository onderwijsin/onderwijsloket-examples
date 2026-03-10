# Onderwijsloket API – Example Repository

This repository contains practical examples demonstrating how to work with the **Onderwijsloket
API** using the **Directus SDK** and **Algolia search client**.

The examples are written in **TypeScript** and show how to:

- Connect to the Onderwijsloket API
- Query Directus collections
- Work with relational data
- Process content documents
- Perform search queries with Algolia
- Implement faceting and multi-index search

The code is structured to be **easy to read, copy, and adapt** for your own applications. Each file
acts as a **self-contained script** that can be executed directly from the command line.

---

## Documentation

For full documentation of the Onderwijsloket API, including data models, authentication, and
integration guides, see:

**Onderwijsloket API Developer Documentation**

[https://docs.onderwijsloket.com](https://docs.onderwijsloket.com)

---

## Requirements

Before running the examples you will need:

- **Node.js 18+** (recommended)
- **pnpm**, **npm**, or **yarn**
- An **Onderwijsloket API token**

You can request API access here:

[https://onderwijsloket.com/access-request](https://onderwijsloket.com/access-request)

---

## Installation

Clone the repository and install dependencies:

```bash
git clone https://github.com/onderwijsin/onderwijsloket-examples.git
cd onderwijsloket-examples
pnpm install
```

---

## Configuration

Copy the provided example environment file:

```bash
cp example.env .env
```

Then fill in the required values:

```env
DIRECTUS_URL=https://content.onderwijsloket.com
DIRECTUS_TOKEN=your_directus_api_token

ALGOLIA_APP_ID=your_algolia_app_id
ALGOLIA_TOKEN=your_algolia_search_token
```

These credentials allow the examples to authenticate with:

- the **Onderwijsloket Directus API**
- the **Algolia search API**

---

## Running the Examples

Each example can be executed using the provided pnpm scripts. Check the `package.json` file for a
list of available scripts.

```bash
pnpm fetch:article
pnpm search:programs
```

---

## Project Structure

```txt
.
├── src
│   ├── examples
│   │   ├── algolia-client.ts
│   │   ├── directus-client.ts
│   │   ├── editor-nodes.ts
│   │   ├── inject-data.ts
│   │   ├── get-nested-relationship.ts
│   │   │
│   │   ├── fetch-algolia-api-key.ts
│   │   ├── fetch-article-by-slug.ts
│   │   ├── fetch-filtered-faqs.ts
│   │   ├── fetch-institution-with-programs.ts
│   │   │
│   │   ├── search-salary-faqs.ts
│   │   ├── search-articles-with-facets.ts
│   │   ├── search-multiple-indexes.ts
│   │   ├── search-programs.ts
│   │   └── search-regional-education-desks.ts
│   │
│   ├── scripts
│   │   └── generate-types.js
│   │
│   └── types
│       ├── schema.ts
│       └── geolocation.d.ts
│
├── example.env
├── package.json
└── tsconfig.json
```

---

## Example Topics

This repository includes examples for:

### Directus API

- Fetching content by slug
- Query filtering
- Working with relational data
- Flattening junction tables
- Processing Tiptap content documents
- Fetching nested relationships

### Algolia Search

- Basic search queries
- Faceted search
- Multi-index search
- Geolocation search
- Generating filter queries
- Fetching available facets

---

## Contributing

If you find issues with the examples or want to suggest improvements, feel free to open an issue or
submit a pull request.

---

## License

This repository is provided as example code for working with the Onderwijsloket API. Do with it as
you please. See `LICENSE` for more details.
