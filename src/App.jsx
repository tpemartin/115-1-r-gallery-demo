import { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardActionArea, CardContent, Chip, Container, Divider, Grid, Link, Paper, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import FolderOpenRounded from '@mui/icons-material/FolderOpenRounded';
import PlayCircleOutlineRounded from '@mui/icons-material/PlayCircleOutlineRounded';
import RefreshRounded from '@mui/icons-material/RefreshRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded';
import { classPractice, course, groupEndpoints, groups } from './config.js';
import { demoProjects, testCardCopy } from './demo.js';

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
    ...testCardCopy.get(item.id),
  })).filter(project => project.title);
}

function DemoIllustration({ project }) {
  const bars = [34,58,42,76,61,92,70,106];
  return <Box sx={{width:'100%',height:'100%',display:'grid',placeItems:'center', bgcolor: project.color, color:'#284d4c'}}>
    <svg viewBox="0 0 360 190" width="100%" height="100%" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <g stroke="#ffffff" strokeOpacity=".8" strokeWidth="1.3"><path d="M46 38H314M46 72H314M46 106H314M46 140H314M46 154H314"/></g>
      {project.visual === 'bars' ? bars.map((h,i)=><rect key={i} x={62+i*29} y={154-h} width="19" height={h} rx="4" fill={i%2?'#3c7975':'#7ba6a0'}/>) : project.visual === 'line' ? <><path d="M48 137 L82 124 L116 135 L150 98 L185 108 L220 66 L256 83 L312 38 L312 154 L48 154Z" fill="#6f929f" opacity=".2"/><path d="M48 137 L82 124 L116 135 L150 98 L185 108 L220 66 L256 83 L312 38" stroke="#356e7c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none"/>{[ [48,137],[82,124],[116,135],[150,98],[185,108],[220,66],[256,83],[312,38]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#356e7c"/> )}</> : Array.from({length:28},(_,i)=><circle key={i} cx={55+(i*43)%249} cy={35+(i*37)%112} r={4+i%4} fill={i%3?'#526f82':'#bd7d42'} opacity=".75"/>)}
    </svg>
  </Box>;
}

function ProjectMedia({project, detail=false}) {
  if (detail && project.videoId) return <Box component="iframe" title={project.title} src={`https://www.youtube-nocookie.com/embed/${project.videoId}`} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen sx={{ width:'100%',height:'100%',border:0,display:'block' }}/>;
  if (project.visual) return <DemoIllustration project={project}/>;
  if (project.videoId) return <Box component="img" src={`https://i.ytimg.com/vi/${project.videoId}/hqdefault.jpg`} alt="" loading="lazy" sx={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>;
  return <Stack alignItems="center" justifyContent="center" height="100%" bgcolor="#e3efec"><PlayCircleOutlineRounded fontSize="large"/><Typography color="text.secondary">Video unavailable</Typography></Stack>;
}

function ProjectCard({ project, number, onOpen }) {
  return <Card component="article" variant="outlined" sx={{height:'100%',overflow:'hidden',transition:'transform .16s, box-shadow .16s', '&:hover':{transform:'translateY(-3px)',boxShadow:'0 12px 30px #153e4118'}}}>
    <CardActionArea onClick={()=>onOpen(project)} aria-label={`Read project: ${project.title}`} sx={{height:'100%',display:'flex',flexDirection:'column',alignItems:'stretch'}}>
      <Box sx={{aspectRatio:'16/9',position:'relative',overflow:'hidden'}}><ProjectMedia project={project}/><Chip label={`Project ${String(number).padStart(2,'0')}`} size="small" sx={{position:'absolute',left:12,top:12,bgcolor:'#fffffff2',fontWeight:600}}/>{project.videoId&&<PlayCircleOutlineRounded sx={{position:'absolute',right:14,bottom:14,color:'white',fontSize:38,filter:'drop-shadow(0 2px 4px #0009)'}}/>}</Box>
      <CardContent sx={{p:2.5,flex:1}}>
        {project.category&&<Typography variant="body2" color="primary.main" fontWeight={700} mb={.75}>{project.category}</Typography>}
        <Typography component="h2" variant="h5" fontSize="1.2rem" mb={1.25} lineHeight={1.4}>{project.title}</Typography>
        <Typography color="text.secondary" sx={{lineHeight:1.7,display:'-webkit-box',WebkitBoxOrient:'vertical',WebkitLineClamp:3,overflow:'hidden',overflowWrap:'anywhere'}}>{project.summary||'No summary provided.'}</Typography>
      </CardContent>
      <Divider/><Stack direction="row" alignItems="center" justifyContent="space-between" sx={{p:2.5,color:'primary.main'}}><Typography fontWeight={700}>Read project</Typography><ChevronRightRounded/></Stack>
    </CardActionArea>
  </Card>;
}

function ProjectDetail({project, number, total, onBack, onPrevious, onNext, demo}) {
  return <Stack spacing={3}>
    <Stack direction="row" justifyContent="space-between" alignItems="center" gap={1} flexWrap="wrap"><Button startIcon={<ArrowBackRounded/>} onClick={onBack}>Back to gallery</Button><Typography color="text.secondary" variant="body2">Project {number} of {total}</Typography></Stack>
    <Paper variant="outlined" sx={{p:{xs:2.5,md:4}}}>
      <Stack direction="row" gap={1} flexWrap="wrap" mb={2}><Chip label={`Project ${String(number).padStart(2,'0')}`} size="small" color="primary"/>{project.category&&<Chip label={project.category} size="small" variant="outlined"/>}{demo&&<Chip label="Demo" size="small" variant="outlined"/>}</Stack>
      <Typography component="h1" variant="h3" sx={{fontSize:{xs:'1.85rem',md:'2.45rem'},lineHeight:1.35,mb:3,overflowWrap:'anywhere'}}>{project.title}</Typography>
      <Grid container spacing={{xs:3,md:4}}>
        <Grid item xs={12} md={7}><Box sx={{aspectRatio:'16/9',overflow:'hidden',borderRadius:2}}><ProjectMedia project={project} detail/></Box>{demo?<Typography variant="body2" color="text.secondary" mt={1}>Illustrative video cover — actual submissions will display their YouTube video here.</Typography>:project.videoId&&<Link variant="body2" href={`https://youtu.be/${project.videoId}`} target="_blank" rel="noopener noreferrer" sx={{display:'inline-block',mt:1}}>Watch on YouTube</Link>}</Grid>
        <Grid item xs={12} md={5}><Typography component="h2" variant="h5" mb={1.5}>Project summary</Typography><Typography color="text.secondary" sx={{lineHeight:1.85,whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{project.summary||'No summary provided.'}</Typography><Divider sx={{my:3}}/><Typography component="h2" variant="h6" mb={1} fontWeight={700}>Project files</Typography><Typography color="text.secondary" mb={2}>Dataset, documentation and analysis notebooks</Typography><Button fullWidth variant="contained" startIcon={<FolderOpenRounded/>} disabled={!project.folderUrl} {...(project.folderUrl?{component:'a',href:project.folderUrl,target:'_blank',rel:'noopener noreferrer'}:{})}>Open project folder</Button>{demo&&<Typography variant="body2" color="text.secondary" mt={1}>Demo only — no student file linked.</Typography>}</Grid>
      </Grid>
    </Paper>
    <Stack direction="row" justifyContent="space-between"><Button disabled={number===1} startIcon={<ChevronLeftRounded/>} onClick={onPrevious}>Previous project</Button><Button disabled={number===total} endIcon={<ChevronRightRounded/>} onClick={onNext}>Next project</Button></Stack>
  </Stack>;
}

export default function App() {
  const [group, setGroup] = useState(selectedGroup);
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState([]);
  const [status, setStatus] = useState('loading');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [projectId, setProjectId] = useState(()=>new URLSearchParams(location.search).get('project'));
  const params = new URLSearchParams(location.search);
  const practice = classPractice.enabled || params.get('practice') === '1';
  const demo = !practice && params.get('demo') === '1';
  const endpoint = practice ? classPractice.endpoint : groupEndpoints[group];

  useEffect(() => {
    const controller = new AbortController();
    let inFlight = false;
    setProjects([]); setLastUpdated(null); setQuery('');
    if (demo) { setProjects(group==='A'?demoProjects:[]); setStatus('ready'); return; }
    if (!endpoint) {
      if (practice) setProjects(demoProjects);
      setStatus('unconfigured');
      return;
    }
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
  }, [endpoint, group, refresh, demo, practice]);

  useEffect(()=>{const listener=()=>{setGroup(selectedGroup());setProjectId(new URLSearchParams(location.search).get('project'));};window.addEventListener('popstate',listener);return()=>window.removeEventListener('popstate',listener);},[]);

  const matching = projects.map((project,index) => ({project,index})).filter(({project}) => `${project.title} ${project.summary}`.toLowerCase().includes(query.trim().toLowerCase()));

  function changeGroup(_, value) {
    if (!value) return;
    setGroup(value);setProjectId(null);
    const url = new URL(location.href); url.searchParams.set('group', value);url.searchParams.delete('project'); history.pushState(null, '', url);
  }
  function selectProject(project){const url=new URL(location.href);if(project)url.searchParams.set('project',project.id);else url.searchParams.delete('project');history.pushState(null,'',url);setProjectId(project?.id??null);window.scrollTo(0,0);}
  const detailIndex = projects.findIndex(project=>project.id===projectId);

  return <>
    <Box component="header" sx={{ bgcolor: '#153e41', color: 'white' }}>
      <Container maxWidth="lg" sx={{ py: 2.25 }}><Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}><Typography fontWeight={700}>{course.name}</Typography><Chip label={course.term} sx={{ bgcolor: '#fff', color: '#153e41', fontWeight: 700 }}/></Stack></Container>
      <Divider sx={{ borderColor: '#ffffff29' }}/>
      {!projectId&&<Container maxWidth="lg" sx={{ py: { xs: 4, md: 5.5 } }}>
        <Typography variant="overline" color="#b5e1d7" fontWeight={700}>Student showcase</Typography>
        <Typography component="h1" variant="h3" sx={{ fontSize: { xs: '2.25rem', md: '3.3rem' }, mt: 1, mb: 1.75 }}>{practice ? 'Practice Project Gallery' : 'Final Project Gallery'}</Typography>
        <Typography maxWidth={650} sx={{ color: '#d0e7e3', lineHeight: 1.8 }}>{practice ? 'Submit a practice project to see its card appear in the class gallery.' : 'Explore final projects, watch project introductions, and view the analysis files.'}</Typography>
        {practice && classPractice.formUrl && <Button variant="contained" href={classPractice.formUrl} target="_blank" rel="noopener noreferrer" sx={{ mt: 2, bgcolor: '#fff', color: '#153e41', '&:hover': { bgcolor: '#d0e7e3' } }}>Open practice form</Button>}
      </Container>}
    </Box>
    <Container component="main" maxWidth="lg" sx={{ py: 4 }}>
      {demo&&<Alert severity="info" sx={{mb:3}}>Design preview. Select a sample card to open its project page.</Alert>}
      {projectId&&detailIndex>=0?<ProjectDetail project={projects[detailIndex]} number={detailIndex+1} total={projects.length} onBack={()=>selectProject(null)} onPrevious={()=>selectProject(projects[detailIndex-1])} onNext={()=>selectProject(projects[detailIndex+1])} demo={Boolean(projects[detailIndex].visual)}/>:<>
      {projectId&&status==='ready'&&<Alert severity="warning" sx={{mb:3}} action={<Button onClick={()=>selectProject(null)}>Back to gallery</Button>}>Project not found.</Alert>}
      <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, mb: 4 }}>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems={{ md: 'center' }} justifyContent="space-between">
          {!practice && <Stack spacing={0.75}><Typography fontWeight={700}>Browse by group</Typography><ToggleButtonGroup size="small" color="primary" exclusive value={group} onChange={changeGroup} aria-label="Project group">{groups.map(value => <ToggleButton key={value} value={value} sx={{ minWidth: 44 }}>{value}</ToggleButton>)}</ToggleButtonGroup></Stack>}
          <TextField size="small" label="Search projects" value={query} onChange={event => setQuery(event.target.value)} sx={{ width: { xs: '100%', md: 300 } }}/>
        </Stack>
      </Paper>
      <Stack direction="row" alignItems="center" justifyContent="space-between" mb={2.5} gap={2}>
        <Box><Typography component="h2" variant="h5">{practice ? 'Class practice projects' : `Group ${group}`}</Typography><Typography color="text.secondary">{status === 'ready' ? `${matching.length} of ${projects.length} projects` : 'Project showcase'}</Typography></Box>
        <Button disabled={!endpoint} startIcon={<RefreshRounded/>} onClick={() => setRefresh(n => n + 1)}>Refresh</Button>
      </Stack>
      {status === 'unconfigured' && <Alert severity="info">{practice ? 'Sample projects are shown while the practice form is being connected.' : `Group ${group} is not connected to a submission form yet.`}</Alert>}
      {status === 'loading' && <Alert severity="info">Loading projects…</Alert>}
      {status === 'error' && <Alert severity="warning" action={<Button onClick={() => setRefresh(n => n + 1)}>Retry</Button>}>Could not load the latest projects. Please try again.{lastUpdated ? ' Showing the last successfully loaded projects.' : ''}</Alert>}
      {status === 'ready' && !matching.length && <Paper variant="outlined" sx={{ p: 5, textAlign: 'center' }}><Typography variant="h6">{projects.length ? 'No matching projects' : 'No projects submitted yet'}</Typography><Typography color="text.secondary" mt={1}>{projects.length ? 'Try a different keyword.' : 'Submitted projects will appear here automatically.'}</Typography></Paper>}
      <Grid container spacing={3} sx={{ mt: 0.5 }}>{matching.map(({project,index}) => <Grid item key={project.id} xs={12} sm={6} lg={4}><ProjectCard project={project} number={index+1} onOpen={selectProject}/></Grid>)}</Grid>
      {lastUpdated && <Typography variant="body2" color="text.secondary" mt={3}>Last updated: {lastUpdated.toLocaleTimeString('en-US')} · Refreshes every minute</Typography>}
      </>}
    </Container>
    <Box component="footer" sx={{ borderTop: '1px solid #dae3e3', py: 3, mt: 4 }}><Container maxWidth="lg"><Typography color="text.secondary">{course.term} · {course.name}</Typography></Container></Box>
  </>;
}
