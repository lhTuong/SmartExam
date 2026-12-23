package com.hutech.quizbackend.service.Impl;

import com.hutech.quizbackend.repository.ResultRepository;
import com.hutech.quizbackend.service.IResultService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class ResultService implements IResultService {

    private final ResultRepository resultRepository;

    @Override
    public void softDeleteResults(List<Long> ids) {
        resultRepository.softDeleteByIds(ids);
    }
}
