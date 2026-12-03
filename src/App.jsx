import { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, Container, Dialog, DialogContent, DialogTitle, Divider, Grid, IconButton, Link, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import FolderOpenRounded from '@mui/icons-material/FolderOpenRounded';
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { course, groupEndpoints, groups } from './config.js';

function selectedGroup() {
  const value = new URLSearchParams(location.search).get('group')?.toUpperCase();
  return groups.includes(value) ? value : 'A';
}

function youtubeId(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : null;
    return /^[A-Za-z0-9_-]{11}$/.test(id ?? '') ? id : null;
  } catch { return null; }
}

function projectFolder(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'drive.google.com' && url.pathname.startsWith('/drive/folders/') ? url.href : null;
  } catch { return null; }
}

// Explicit field selection prevents accidental display of private fields. The API itself must also filter them.
function normalizeProjects(value) {
  if (!Array.isArray(value)) throw new Error('Expected a project array');
  return value.map((item, index) => ({
    id: String(item.id ?? `project-${index + 1}`),
    title: String(item.title ?? '').trim(),
    summary: String(item.summary ?? '').trim(),
    videoId: youtubeId(item.videoUrl),
    folderUrl: projectFolder(item.folderUrl),
  })).filter(project => project.title);
}

function ProjectCard({ project, number, onVideo }) {
  return <Card component="article" variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
    <Box sx={{ aspectRatio: '16/9', bgcolor: '#e3efec', display: 'grid', placeItems: 'center', overflow: 'hidden', position: 'relative' }}>
      {project.videoId ? <Button onClick={() => onVideo(project)} aria-label={`Play video: ${project.title}`} sx={{ width: '100%', height: '100%', borderRadius: 0, p: 0 }}>
        <Box component="img" src={`https://i.ytimg.com/vi/${project.videoId}/hqdefault.jpg`} alt="" loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover' }}/>
        <PlayCircleOutlineRounded sx={{ position: 'absolute', color: 'white', fontSize: 64, filter: 'drop-shadow(0 2px 5px #0009)' }}/>
      </Button> : <Typography color="text.secondary">Video unavailable</Typography>}
      <Chip label={`Project ${String(number).padStart(2,'0')}`} size="small" sx={{ position: 'absolute', left: 12, top: 12, bgcolor: 'white' }}/>
    </Box>
    <CardContent sx={{ flex: 1, p: 2.5 }}>
      <Typography component="h2" variant="h5" fontSize="1.2rem" mb={1.25}>{project.title}</Typography>
      <Typography color="text.secondary" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', lineHeight: 1.7 }}>{project.summary || 'No summary provided.'}</Typography>
    </CardContent>
    <Divider/>
    <Box sx={{ p: 2 }}>{project.folderUrl ? <Button fullWidth component="a" href={project.folderUrl} target="_blank" rel="noopener noreferrer" variant="outlined" startIcon={<FolderOpenRounded/>}>Open project folder</Button> : <Typography color="text.secondary" textAlign="center">Project folder unavailable</Typography>}</Box>
  </Card>;
}

export default function App() {
  const [group, setGroup] = useState(selectedGroup);
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState('loading');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [video, setVideo] = useState(null);
  const endpoint = groupEndpoints[group];

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    setProjects([]); setLastUpdated(null); setQuery('');
    if (!endpoint) { setStatus('unconfigured'); return; }
    setStatus('loading');
    async function load() {
      if (inFlight || controller.signal.aborted) return;
      inFlight = true;
      try {
        const url = new URL(endpoint);
        url.searchParams.set('t', String(Date.now()));
        const response = await fetch(url, { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Unable to load projects');
        const data = normalizeProjects(await response.json());
        if (!controller.signal.aborted) { setProjects(data); setLastUpdated(new Date()); setStatus('ready'); }
      } catch (error) {
        if (!controller.signal.aborted) setStatus('error');
      } finally { inFlight = false; }
    }
    load();
    const timer = setInterval(load, 60000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [endpoint, group, refresh]);

  const matching = projects.map((project,index) => ({project,index})).filter(({project}) => `${project.title} ${project.summary}`.toLowerCase().includes(query.trim().toLowerCase()));

  function changeGroup(_, value) {
    if (!value) return;
    setGroup(value);
    const url = new URL(location.href); url.searchParams.set('group', value); history.replaceState(null, '', url);
  }

  return <>
    <Box component="header" sx={{ bgcolor: '#153e41', color: 'white' }}>
      <Container maxWidth="lg" sx={{ py: 2.25 }}><Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}><Typography fontWeight={700}>{course.name}</Typography><Chip label={course.term} sx={{ bgcolor: '#fff', color: '#153e41', fontWeight: 700 }}/></Stack></Container>
      <Divider sx={{ borderColor: '#ffffff29' }}/>
      <Container maxWidth="lg" sx={{ py: { xs: 5, md: 7 } }}>
        <Typography variant="overline" color="#b5e1d7" fontWeight={700}>Student showcase</Typography>
        <Typography component="h1" variant="h3" sx={{ fontSize: { xs: '2.25rem', md: '3.3rem' }, mt: 1, mb: 1.75 }}>Final Project Gallery</Typography>
        <Typography maxWidth={650} sx={{ color: '#d0e7e3', lineHeight: 1.8 }}>探索同學的期末專題，觀看研究介紹，並進一步查閱完整的資料分析成果。</Typography>
      </Container>
    </Box>
    <Container component="main" maxWidth="lg" sx={{ py: 4 }}>
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mb: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }} justifyContent="space-between">
          <Stack spacing={0.75}><Typography fontWeight={700}>Browse by group</Typography><ToggleButtonGroup size="small" color="primary" exclusive value={group} onChange={changeGroup} aria-label="Project group">{groups.map(value => <ToggleButton key={value} value={value} sx={{ minWidth: 44 }}>{value}</ToggleButton>)}</ToggleButtonGroup></Stack>
          <TextField size="small" label="Search projects" value={query} onChange={event => setQuery(event.target.value)} sx={{ width: { xs: '100%', md: 300 } }}/>
        </Stack>
      </Paper>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2.5} gap={2}>
        <Box><Typography component="h2" variant="h5">Group {group}</Typography><Typography color="text.secondary">{status === 'ready' ? `${matching.length} of ${projects.length} projects` : 'Project showcase'}</Typography></Box>
        <Button disabled={!endpoint} startIcon={<RefreshRounded/>} onClick={() => setRefresh(n => n + 1)}>Refresh</Button>
      </Stack>
      {status === 'unconfigured' && <Alert severity="info">Group {group} 尚未連接繳交資料。正式串接後，作品會自動出現在此頁。</Alert>}
      {status === 'loading' && <Alert severity="info">Loading projects…</Alert>}
      {status === 'error' && <Alert severity="warning" action={<Button onClick={() => setRefresh(n => n + 1)}>Retry</Button>}>無法取得最新作品，請稍後重試。{lastUpdated ? ' 下方保留上次成功取得的作品。' : ''}</Alert>}
      {status === 'ready' && !matching.length && <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}><Typography variant="h6">{projects.length ? 'No matching projects' : 'No projects submitted yet'}</Typography><Typography color="text.secondary" mt={1}>{projects.length ? 'Try a different keyword.' : '作品送出後，展示頁會自動更新。'}</Typography></Paper>}
      <Grid container spacing={3} sx={{ mt: 0.5 }}>{matching.map(({project,index}) => <Grid item key={project.id} xs={12} sm={6} lg={4}><ProjectCard project={project} number={index+1} onVideo={setVideo}/></Grid>)}</Grid>
      {lastUpdated && <Typography variant="body2" color="text.secondary" mt={3}>Last updated: {lastUpdated.toLocaleTimeString()} · Refreshes every minute</Typography>}
    </Container>
    <Box component="footer" sx={{ borderTop: '1px solid #dae3e3', py: 3, mt: 4 }}><Container maxWidth="lg"><Typography color="text.secondary">{course.term} · {course.chineseName}</Typography></Container></Box>
    <Dialog open={Boolean(video)} onClose={() => setVideo(null)} maxWidth="md" fullWidth>
      {video && <><DialogTitle sx={{ pr: 6 }}>{video.title}<IconButton aria-label="Close video" onClick={() => setVideo(null)} sx={{ position: 'absolute', right: 12, top: 12 }}><CloseRounded/></IconButton></DialogTitle><DialogContent><Box component="iframe" title={video.title} src={`https://www.youtube-nocookie.com/embed/${video.videoId}`} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen sx={{ width: '100%', aspectRatio: '16/9', border: 0 }}/><Link href={`https://youtu.be/${video.videoId}`} target="_blank" rel="noopener noreferrer">Watch on YouTube</Link></DialogContent></>}
    </Dialog>
  </>;
}
