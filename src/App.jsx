
import './App.css';

import { useState } from 'react';

import {
  Typography,
  Container,
  Paper,
  Stack,
  Tabs,
  Tab,
  Box
} from '@mui/material';

import Login from './components/Login';
import PostForm from './components/PostForm';
import PostList from './components/PostList';
import Profile from './components/Profile';

function App() {
  const [page, setPage] = useState('questions');

  return (
    <Container maxWidth="md">
      <Stack spacing={3} sx={{ py: 4 }}>

        {/* サイトタイトル */}
        <Box>
          <Typography
            variant="h3"
            fontWeight="bold"
            textAlign="center"
          >
            どっち派？
          </Typography>

          <Typography
            textAlign="center"
            color="text.secondary"
          >
            あなたは多数派？それとも少数派？
          </Typography>
        </Box>

        {/* ログイン */}
        <Paper elevation={2} sx={{ p: 3 }}>
          <Login />
        </Paper>

        {/* ページ切り替え */}
        <Paper elevation={1}>
          <Tabs
            value={page}
            onChange={(event, value) => setPage(value)}
            variant="fullWidth"
          >
            <Tab
              label="みんなの質問"
              value="questions"
            />

            <Tab
              label="マイページ"
              value="profile"
            />
          </Tabs>
        </Paper>

        {/* 質問ページ */}
        {page === 'questions' && (
          <Stack spacing={3}>

            <Paper elevation={2} sx={{ p: 3 }}>
              <Typography
                variant="h5"
                fontWeight="bold"
                gutterBottom
              >
                質問を投稿する
              </Typography>

              <PostForm />
            </Paper>

            <Paper elevation={2} sx={{ p: 3 }}>
              <Typography
                variant="h5"
                fontWeight="bold"
                gutterBottom
              >
                みんなの質問
              </Typography>

              <PostList />
            </Paper>

          </Stack>
        )}

        {/* プロフィールページ */}
        {page === 'profile' && (
          <Profile />
        )}

      </Stack>
    </Container>
  );
}

export default App;
