
import { useState } from 'react';
import {
  addDoc,
  collection,
  serverTimestamp
} from 'firebase/firestore';
import {
  Box,
  Button,
  TextField,
  Typography,
  Stack
} from '@mui/material';
import { db, auth } from '../firebase';

function PostForm() {
  const [question, setQuestion] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!auth.currentUser) {
      alert('ログインしてください');
      return;
    }

    if (!question.trim() || !optionA.trim() || !optionB.trim()) {
      alert('すべての項目を入力してください');
      return;
    }

    try {
      setLoading(true);

      await addDoc(collection(db, 'posts'), {
        question: question.trim(),
        optionA: optionA.trim(),
        optionB: optionB.trim(),
        name: auth.currentUser.displayName || 'ユーザー',
        uid: auth.currentUser.uid,
        createdAt: serverTimestamp()
      });

      setQuestion('');
      setOptionA('');
      setOptionB('');
      alert('質問を投稿しました！');

    } catch (error) {
      console.error(error);
      alert('投稿できませんでした');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box>
      <Stack spacing={2}>
        <TextField
          label="質問"
          placeholder="例：朝ごはんはパン派？ごはん派？"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          fullWidth
        />

        <TextField
          label="選択肢 A"
          placeholder="例：パン"
          value={optionA}
          onChange={(e) => setOptionA(e.target.value)}
          fullWidth
        />

        <TextField
          label="選択肢 B"
          placeholder="例：ごはん"
          value={optionB}
          onChange={(e) => setOptionB(e.target.value)}
          fullWidth
        />

        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={loading}
        >
          {loading ? '投稿中...' : '質問を投稿する'}
        </Button>
      </Stack>
    </Box>
  );
}

export default PostForm;
