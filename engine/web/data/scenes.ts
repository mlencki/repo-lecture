import { useQuery } from '@tanstack/react-query';
import { answerOf, api } from './server.ts';

export const useSceneExamples = () => useQuery({ queryKey: ['scenes'], queryFn: () => answerOf(api.scenes.$get()) });
