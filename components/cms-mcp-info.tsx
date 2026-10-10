export function CMSMCPInfo() {
  const enabled = process.env.MCP_ENABLED === '1' && process.env.CMS_ENABLED === '1'
  const configuredOrigin = process.env.MCP_OAUTH_ORIGIN || process.env.NEXT_PUBLIC_SITE_URL
  const origin = configuredOrigin?.replace(/\/$/, '')
  const resource = origin ? `${origin}/api/cms/mcp` : undefined
  const issuer = origin ? `${origin}/api/cms/mcp/oauth` : undefined
  const oauthEndpoints = [
    { name: 'Protected resource discovery', method: 'GET', path: '/.well-known/oauth-protected-resource/api/cms/mcp', link: true },
    { name: 'OAuth server discovery', method: 'GET', path: '/.well-known/oauth-authorization-server/api/cms/mcp/oauth', link: true },
    { name: 'Authorization and consent', method: 'GET', path: '/api/cms/mcp/oauth/authorize' },
    { name: 'Token exchange and refresh', method: 'POST', path: '/api/cms/mcp/oauth/token' },
    { name: 'Client registration', method: 'POST', path: '/api/cms/mcp/oauth/register' },
    { name: 'Token revocation', method: 'POST', path: '/api/cms/mcp/oauth/revoke' },
  ]
  return (
    <section id="mcp-connection-guide" style={{ margin: '24px 0', padding: 24, border: '1px solid var(--theme-elevation-150)', borderRadius: 8, overflowWrap: 'anywhere' }}>
      <h2>Manage content with MCP</h2>
      <p>Connect an MCP client using OAuth, then sign in here to approve access to Projects and Pages.</p>
      {origin ? (
        <>
          {!enabled && <p>MCP connections are currently disabled. These are the configured URLs.</p>}
          <p><strong>MCP server URL:</strong> <code>{resource}</code></p>
          <h3>Connect using OAuth</h3>
          <ol>
            <li>In your MCP client, add a remote HTTP server and paste the MCP server URL above.</li>
            <li>Select OAuth authentication. Your client discovers the OAuth endpoints automatically.</li>
            <li>When the browser opens, sign in to the CMS and choose the project and page permissions to allow.</li>
            <li>Select Allow access, then return to your client to manage content.</li>
          </ol>
          <p>Read access includes drafts and reusable images. Project or page edit access also enables image uploads through the <code>uploadMedia</code> MCP tool. It accepts ChatGPT image attachments up to 10 MiB or base64 images up to 3 MiB, and returns a media ID for project covers and galleries. Edit access includes publishing. Delete access permanently removes projects. New content starts as a draft.</p>
          <p>Connections expire after 30 days. Reconnect to renew access or add permissions, including page access.</p>
          <h3>Admin URLs</h3>
          <ul>
            <li>CMS dashboard and this guide: <a href="/cms#mcp-connection-guide">{origin}/cms#mcp-connection-guide</a></li>
            <li>CMS login: <a href="/cms/login">{origin}/cms/login</a></li>
            <li>Manage OAuth connections: <a href="/cms/collections/mcp-connections">{origin}/cms/collections/mcp-connections</a></li>
            <li>Manage API keys: <a href="/cms/collections/payload-mcp-api-keys">{origin}/cms/collections/payload-mcp-api-keys</a></li>
          </ul>
          <p>To disconnect an OAuth client, open its connection, check Revoked, and save. Deleting the connection also revokes access.</p>
          <details>
            <summary>OAuth URLs for manual client setup</summary>
            <p>OAuth issuer: <code>{issuer}</code></p>
            <p>OAuth resource: <code>{resource}</code></p>
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse', marginBottom: 16 }}>
              <thead><tr><th scope="col">Purpose</th><th scope="col">Method</th><th scope="col">URL</th></tr></thead>
              <tbody>{oauthEndpoints.map(endpoint => (
                <tr key={endpoint.path}>
                  <th scope="row" style={{ padding: '8px 12px 8px 0', verticalAlign: 'top' }}>{endpoint.name}</th>
                  <td style={{ padding: '8px 12px 8px 0', verticalAlign: 'top' }}>{endpoint.method}</td>
                  <td style={{ padding: '8px 0', verticalAlign: 'top' }}>
                    {endpoint.link ? <a href={endpoint.path}>{origin}{endpoint.path}</a> : <code>{origin}{endpoint.path}</code>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
            <p>Your client opens the authorization URL with its client ID, registered callback URL, permissions, resource, and PKCE challenge. Opening that URL by itself does not start a valid connection.</p>
            <p>The callback URL comes from your MCP client and must exactly match the URL registered for it. Client registration supports public clients and clients using a secret in the token request.</p>
          </details>
          <h3>Connect using an API key</h3>
          <p>Open MCP → API Keys, create a key, and select the allowed operations. Project or page Create permission enables image uploads. Use the same MCP server URL with <code>Authorization: Bearer &lt;your-key&gt;</code>. Manage API keys separately from OAuth connections.</p>
          <p>A hosted MCP client needs your site’s public HTTPS URL. A localhost URL works with clients running on this computer.</p>
        </>
      ) : <p>Configure the site’s MCP URL to show the connection guide. Set MCP_OAUTH_ORIGIN and enable MCP_ENABLED after applying the CMS migrations.</p>}
      <a href="/cms/collections/mcp-connections">Manage and revoke your MCP connections</a>
      <p><a href="/cms/collections/payload-mcp-api-keys">Manage Payload MCP API keys</a> for clients that use a Bearer API key.</p>
    </section>
  )
}
